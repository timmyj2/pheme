import fs from "node:fs";
import path from "node:path";
import { HttpError } from "./http-error.ts";
import { gitStatus, lockMessage, runGit, validBranchName, withRepoLock, type GitStatus } from "./git.ts";

export interface WorktreeInfo {
  path: string;
  branch?: string;
  detached: boolean;
  head: string;
  main: boolean;
  dirty: boolean;
  changed: number;
  ahead: number;
  behind: number;
  /** Chats whose project folder is this worktree. */
  chats: { id: string; title: string }[];
}

export interface WorktreeChat {
  id: string;
  title: string;
  projectDir?: string;
}

/** True when `dest` is not inside `root` after both are resolved. Works with either path style. */
export function worktreePathAllowed(root: string, dest: string, p: path.PlatformPath = path): boolean {
  const resolvedRoot = p.resolve(root);
  const resolvedDest = p.resolve(dest);
  if (samePath(resolvedRoot, resolvedDest, p)) return false;
  const rel = p.relative(resolvedRoot, resolvedDest);
  if (rel === "") return false;
  if (p.isAbsolute(rel)) return true;
  const parts = rel.split(p.sep);
  return parts[0] === "..";
}

function samePath(a: string, b: string, p: path.PlatformPath): boolean {
  const norm = (s: string) => p.normalize(s).replace(/[\\/]+$/, "");
  return process.platform === "win32" ? norm(a).toLowerCase() === norm(b).toLowerCase() : norm(a) === norm(b);
}

/** `<repo>-worktrees/<slug>` next to the repo, or under the folder chosen in Settings. */
export function worktreeDestination(repoRoot: string, slug: string, parentSetting: string): string {
  const name = path.basename(repoRoot);
  const parent = parentSetting.trim() ? path.resolve(parentSetting.trim()) : path.join(path.dirname(repoRoot), `${name}-worktrees`);
  return path.join(parent, slug);
}

export function worktreeSlug(text: string): string {
  const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "");
  return slug || "work";
}

async function repoRoot(cwd: string): Promise<string> {
  const st = await gitStatus(cwd);
  if (!st.repo || !st.root) throw new HttpError(409, st.problem ?? "This folder is not a Git repository.");
  return st.root;
}

/** The local branch a new line of work should start from: main, master, trunk, then the current branch. No fetch. */
export async function defaultBase(cwd: string): Promise<string> {
  const st = await gitStatus(cwd);
  if (!st.repo || !st.root) throw new HttpError(409, st.problem ?? "This folder is not a Git repository.");
  for (const name of ["main", "master", "trunk"]) {
    if ((await runGit(st.root, ["show-ref", "--verify", "--quiet", `refs/heads/${name}`])).ok) return name;
  }
  if (st.branch) return st.branch;
  throw new HttpError(409, "This repository has no branch to start from.");
}

function isMainWorktree(dir: string): boolean {
  try { return fs.statSync(path.join(dir, ".git")).isDirectory(); } catch { return false; }
}

function parsePorcelain(text: string): { path: string; head: string; branch?: string; detached: boolean }[] {
  const out: { path: string; head: string; branch?: string; detached: boolean }[] = [];
  let cur: { path: string; head: string; branch?: string; detached: boolean } | null = null;
  for (const line of text.split("\n")) {
    if (!line.trim()) { if (cur?.path) out.push(cur); cur = null; continue; }
    if (line.startsWith("worktree ")) cur = { path: line.slice(9), head: "", detached: false };
    else if (cur && line.startsWith("HEAD ")) cur.head = line.slice(5);
    else if (cur && line.startsWith("branch ")) { const ref = line.slice(7); cur.branch = ref.startsWith("refs/heads/") ? ref.slice(11) : ref; }
    else if (cur && line === "detached") cur.detached = true;
  }
  if (cur?.path) out.push(cur);
  return out;
}

async function aheadBehind(dir: string, base: string, branch?: string): Promise<{ ahead: number; behind: number }> {
  if (!branch || branch === base) return { ahead: 0, behind: 0 };
  const r = await runGit(dir, ["rev-list", "--left-right", "--count", `${base}...${branch}`]);
  if (!r.ok) return { ahead: 0, behind: 0 };
  const [behind, ahead] = r.stdout.trim().split(/\s+/).map((n) => Number(n) || 0);
  return { ahead, behind };
}

function sameDir(a: string, b: string): boolean {
  const norm = (s: string) => path.resolve(s).replace(/[\\/]+$/, "");
  try {
    return fs.realpathSync(norm(a)) === fs.realpathSync(norm(b));
  } catch {
    return process.platform === "win32" ? norm(a).toLowerCase() === norm(b).toLowerCase() : norm(a) === norm(b);
  }
}

export interface WorktreeList { base: string; worktrees: WorktreeInfo[] }

export async function gitWorktreeList(cwd: string, chats: WorktreeChat[] = [], baseName?: string): Promise<WorktreeList> {
  const root = await repoRoot(cwd);
  const base = baseName && (await runGit(root, ["show-ref", "--verify", "--quiet", `refs/heads/${baseName}`])).ok ? baseName : await defaultBase(root);
  const listed = await runGit(root, ["worktree", "list", "--porcelain"]);
  if (!listed.ok) throw new HttpError(500, listed.stderr || "Could not list worktrees.");
  const rows = parsePorcelain(listed.stdout);
  const worktrees: WorktreeInfo[] = [];
  for (const row of rows.slice(0, 30)) {
    let status: GitStatus | undefined;
    try { status = await gitStatus(row.path); } catch { status = undefined; }
    const counts = await aheadBehind(row.path, base, row.branch);
    const users = chats.filter((c) => c.projectDir && sameDir(c.projectDir, row.path)).map((c) => ({ id: c.id, title: c.title }));
    worktrees.push({
      path: row.path,
      branch: row.branch,
      detached: row.detached,
      head: row.head,
      main: isMainWorktree(row.path),
      dirty: (status?.files.length ?? 0) > 0,
      changed: (status?.files.length ?? 0) + (status?.moreFiles ?? 0),
      ahead: counts.ahead,
      behind: counts.behind,
      chats: users,
    });
  }
  return { base, worktrees };
}

export interface AddWorktreeRequest {
  name: string;
  base?: string;
  /** Empty uses the sibling `<repo>-worktrees` folder, or the Settings folder. */
  parent?: string;
}

export function gitWorktreeAdd(cwd: string, req: AddWorktreeRequest): Promise<{ path: string; branch: string; base: string }> {
  return withRepoLock(cwd, async () => {
    const root = await repoRoot(cwd);
    const name = typeof req.name === "string" ? req.name.trim() : "";
    if (!(await validBranchName(root, name))) throw new HttpError(400, `"${name}" is not a valid branch name.`);
    if ((await runGit(root, ["show-ref", "--verify", "--quiet", `refs/heads/${name}`])).ok) throw new HttpError(409, `A branch called "${name}" already exists. Pick another name.`);
    const st = await gitStatus(root);
    if (!st.hasCommits) throw new HttpError(409, "This repository has no commits yet, so a worktree cannot be added.");
    const base = (typeof req.base === "string" && req.base.trim()) ? req.base.trim() : await defaultBase(root);
    if (!(await validBranchName(root, base))) throw new HttpError(400, `"${base}" is not a valid branch name.`);
    if (!(await runGit(root, ["show-ref", "--verify", "--quiet", `refs/heads/${base}`])).ok) throw new HttpError(404, `There is no local branch called "${base}".`);
    const dest = worktreeDestination(root, worktreeSlug(name), typeof req.parent === "string" ? req.parent : "");
    if (!worktreePathAllowed(root, dest)) throw new HttpError(400, "A worktree has to live outside this repository's folder.");
    if (fs.existsSync(dest) && fs.readdirSync(dest).length > 0) throw new HttpError(409, `That folder already has files in it: ${dest}`);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    const r = await runGit(root, ["worktree", "add", "-b", name, dest, base]);
    if (!r.ok) {
      throw new HttpError(lockMessage(r.stderr) ? 409 : 500, lockMessage(r.stderr) ?? (r.stderr || "Could not add the worktree."));
    }
    return { path: path.resolve(dest), branch: name, base };
  });
}

export function gitWorktreeRemove(cwd: string, req: { path: string; stash?: boolean; deleteBranch?: boolean }): Promise<{ removed: true; stashed: boolean; branchDeleted: boolean }> {
  return withRepoLock(cwd, async () => {
    const root = await repoRoot(cwd);
    const target = path.resolve(String(req.path ?? ""));
    const listed = await gitWorktreeList(root);
    const row = listed.worktrees.find((w) => sameDir(w.path, target));
    if (!row) throw new HttpError(404, "That worktree is not part of this repository.");
    if (row.main) throw new HttpError(409, "The main working folder cannot be removed.");
    const status = await gitStatus(row.path);
    let stashed = false;
    if (status.files.length > 0) {
      if (!req.stash) throw new HttpError(409, "This worktree has uncommitted changes. Commit them, or set them aside, before removing it. Nothing was deleted.");
      const put = await runGit(row.path, ["stash", "push", "--include-untracked", "-m", `Pheme: set aside before removing worktree ${row.branch ?? ""}`.trim()], { literal: false });
      if (!put.ok) throw new HttpError(409, lockMessage(put.stderr) ?? (put.stderr || "Could not set the changes aside, so the worktree was kept."));
      stashed = true;
      const again = await gitStatus(row.path);
      if (again.files.length > 0) throw new HttpError(409, "Some changes are still in the worktree, so it was kept.");
    }
    const r = await runGit(root, ["worktree", "remove", row.path]);
    if (!r.ok) throw new HttpError(409, lockMessage(r.stderr) ?? (r.stderr || "Could not remove the worktree. Nothing was deleted."));
    let branchDeleted = false;
    if (req.deleteBranch && row.branch) {
      const del = await runGit(root, ["branch", "-d", row.branch]);
      branchDeleted = del.ok;
      if (!del.ok && !/not fully merged/i.test(del.stderr)) throw new HttpError(409, del.stderr || "The worktree was removed, but the branch could not be deleted.");
    }
    return { removed: true, stashed, branchDeleted };
  });
}

export function gitWorktreePrune(cwd: string): Promise<{ pruned: true }> {
  return withRepoLock(cwd, async () => {
    const root = await repoRoot(cwd);
    const r = await runGit(root, ["worktree", "prune"]);
    if (!r.ok) throw new HttpError(500, r.stderr || "Could not prune worktrees.");
    return { pruned: true };
  });
}

/** Merge a worktree's branch into its base, from the main working folder. Fast-forward when possible, otherwise a normal merge. Conflicts stop the merge. */
export function gitWorktreeMerge(cwd: string, baseName?: string): Promise<{ merged: true; method: "fast-forward" | "merge"; branch: string; base: string }> {
  return withRepoLock(cwd, async () => {
    const here = await gitStatus(cwd);
    if (!here.repo || !here.root) throw new HttpError(409, here.problem ?? "This folder is not a Git repository.");
    if (isMainWorktree(here.root) && sameDir(here.root, cwd)) throw new HttpError(409, "Merge from a worktree chat, into the main working folder.");
    const listed = await gitWorktreeList(here.root, [], baseName);
    const mine = listed.worktrees.find((w) => sameDir(w.path, cwd));
    if (!mine || mine.main) throw new HttpError(409, "This chat is not using a linked worktree.");
    if (!mine.branch) throw new HttpError(409, "This worktree is not on a branch, so there is nothing to merge.");
    const main = listed.worktrees.find((w) => w.main);
    if (!main) throw new HttpError(409, "The main working folder could not be found.");
    const mainStatus = await gitStatus(main.path);
    if (mainStatus.files.length > 0) throw new HttpError(409, "The main working folder has uncommitted changes. Commit or set them aside there first. Nothing was merged.");
    const base = listed.base;
    if (mine.branch === base) throw new HttpError(409, `This worktree is already on ${base}.`);
    const ff = await runGit(main.path, ["merge", "--ff-only", mine.branch]);
    if (ff.ok) return { merged: true, method: "fast-forward", branch: mine.branch, base };
    if (!/Not possible to fast-forward|not possible to fast-forward/i.test(ff.stderr)) {
      throw new HttpError(409, ff.stderr.split("\n").slice(0, 4).join(" ").slice(0, 400) || "Could not merge.");
    }
    const merge = await runGit(main.path, ["merge", "--no-edit", mine.branch]);
    if (!merge.ok) {
      await runGit(main.path, ["merge", "--abort"]);
      const why = merge.stderr + "\n" + merge.stdout;
      if (/CONFLICT|conflict/i.test(why)) throw new HttpError(409, `Merging ${mine.branch} into ${base} hit conflicts. The merge was stopped and the main folder was put back as it was. Resolve it in a terminal, or merge by hand. Nothing was left half-merged.`);
      throw new HttpError(409, why.split("\n").filter(Boolean).slice(0, 4).join(" ").slice(0, 400) || "Could not merge.");
    }
    return { merged: true, method: "merge", branch: mine.branch, base };
  });
}
