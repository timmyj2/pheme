import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { gitStartBranch } from "../src/gitbranch.ts";
import { defaultBase, gitWorktreeAdd, gitWorktreeList, gitWorktreeMerge, gitWorktreeRemove, worktreePathAllowed } from "../src/gitworktree.ts";

const saved: Record<string, string | undefined> = {};
const cfgDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "pheme-wt-")));
const dirs: string[] = [];
beforeAll(() => {
  fs.writeFileSync(path.join(cfgDir, "gitconfig"), "[user]\n\tname = T\n\temail = t@example.com\n[commit]\n\tgpgsign = false\n[init]\n\tdefaultBranch = main\n");
  for (const k of ["GIT_CONFIG_GLOBAL", "GIT_CONFIG_NOSYSTEM"]) saved[k] = process.env[k];
  process.env.GIT_CONFIG_GLOBAL = path.join(cfgDir, "gitconfig");
  process.env.GIT_CONFIG_NOSYSTEM = "1";
});
afterAll(() => {
  for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  fs.rmSync(cfgDir, { recursive: true, force: true });
});
afterEach(() => { for (const d of dirs.splice(0)) fs.rmSync(d, { recursive: true, force: true }); });

const git = (cwd: string, ...a: string[]) => execFileSync("git", a, { cwd, encoding: "utf8", env: process.env }).trim();
function repo(): string {
  const d = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "pheme-wt-r-")));
  dirs.push(d);
  git(d, "init", "-q", "-b", "main");
  fs.writeFileSync(path.join(d, "a.txt"), "base\n");
  git(d, "add", ".");
  git(d, "commit", "-qm", "init");
  return d;
}

describe("worktree paths", () => {
  it("refuses a folder inside the repo on both path styles", () => {
    expect(worktreePathAllowed("/repo", "/repo/inside", path.posix)).toBe(false);
    expect(worktreePathAllowed("/repo", "/repo-worktrees/feature", path.posix)).toBe(true);
    expect(worktreePathAllowed("C:\\repo", "C:\\repo\\inside", path.win32)).toBe(false);
    expect(worktreePathAllowed("C:\\repo", "C:\\repo-worktrees\\feature", path.win32)).toBe(true);
  });
});

describe("worktrees", () => {
  it("lists the main worktree and adds one outside the repo", async () => {
    const d = repo();
    expect(await defaultBase(d)).toBe("main");
    const added = await gitWorktreeAdd(d, { name: "feature" });
    dirs.push(path.dirname(added.path));
    expect(added.base).toBe("main");
    expect(added.path.includes(`${path.basename(d)}-worktrees`)).toBe(true);
    expect(fs.existsSync(path.join(added.path, "a.txt"))).toBe(true);
    const list = await gitWorktreeList(d, [{ id: "c1", title: "Plan", projectDir: added.path }]);
    expect(list.worktrees.some((w) => w.main && w.branch === "main")).toBe(true);
    const linked = list.worktrees.find((w) => !w.main);
    expect(linked).toMatchObject({ branch: "feature", dirty: false, chats: [{ id: "c1", title: "Plan" }] });
    await expect(gitWorktreeAdd(d, { name: "inside", parent: d })).rejects.toThrow(/outside/i);
  });

  it("refuses to remove a dirty worktree until the changes are stashed", async () => {
    const d = repo();
    const added = await gitWorktreeAdd(d, { name: "feature" });
    dirs.push(path.dirname(added.path));
    fs.writeFileSync(path.join(added.path, "a.txt"), "dirty\n");
    await expect(gitWorktreeRemove(d, { path: added.path })).rejects.toThrow(/uncommitted/i);
    expect(fs.existsSync(added.path)).toBe(true);
    const gone = await gitWorktreeRemove(d, { path: added.path, stash: true, deleteBranch: true });
    expect(gone.stashed).toBe(true);
    // The branch has no commit of its own, so it counts as merged and can be deleted.
    expect(gone.branchDeleted).toBe(true);
    expect(git(d, "branch", "--list", "feature")).toBe("");
    expect(fs.existsSync(added.path)).toBe(false);
    expect(git(d, "stash", "list")).toMatch(/set aside/);
  });

  it("keeps an unmerged branch when the worktree is removed", async () => {
    const d = repo();
    const added = await gitWorktreeAdd(d, { name: "feature" });
    dirs.push(path.dirname(added.path));
    fs.writeFileSync(path.join(added.path, "a.txt"), "saved\n");
    git(added.path, "commit", "-qam", "feature edit");
    const gone = await gitWorktreeRemove(d, { path: added.path, deleteBranch: true });
    expect(gone.branchDeleted).toBe(false);
    expect(git(d, "branch", "--list", "feature")).toMatch(/feature/);
  });

  it("fast-forwards a clean main folder and stops a conflict without leaving a merge", async () => {
    const d = repo();
    const added = await gitWorktreeAdd(d, { name: "feature" });
    dirs.push(path.dirname(added.path));
    fs.writeFileSync(path.join(added.path, "a.txt"), "feature\n");
    git(added.path, "commit", "-qam", "feature edit");
    const ff = await gitWorktreeMerge(added.path);
    expect(ff).toMatchObject({ method: "fast-forward", branch: "feature", base: "main" });
    expect(fs.readFileSync(path.join(d, "a.txt"), "utf8")).toBe("feature\n");

    fs.writeFileSync(path.join(d, "a.txt"), "main again\n");
    git(d, "commit", "-qam", "main edit");
    const again = await gitWorktreeAdd(d, { name: "other", base: "feature" });
    fs.writeFileSync(path.join(again.path, "a.txt"), "other\n");
    git(again.path, "commit", "-qam", "other edit");
    await expect(gitWorktreeMerge(again.path)).rejects.toThrow(/conflicts/i);
    expect(git(d, "status", "--porcelain")).toBe("");
    expect(fs.readFileSync(path.join(d, "a.txt"), "utf8")).toBe("main again\n");
    fs.writeFileSync(path.join(d, "note.txt"), "busy\n");
    await expect(gitWorktreeMerge(again.path)).rejects.toThrow(/uncommitted/i);
  });

  it("carries changes onto a new branch from here and stashes them when asked", async () => {
    const d = repo();
    fs.writeFileSync(path.join(d, "a.txt"), "local\n");
    const carried = await gitStartBranch(d, { name: "carry", carry: true });
    expect(carried).toMatchObject({ branch: "carry", stashed: false });
    expect(fs.readFileSync(path.join(d, "a.txt"), "utf8")).toBe("local\n");
    expect(git(d, "status", "--porcelain")).toMatch(/a.txt/);
    await expect(gitStartBranch(d, { name: "from-main", base: "main", carry: true })).rejects.toThrow(/Carrying/);
    const stashed = await gitStartBranch(d, { name: "from-main", base: "main", carry: false });
    expect(stashed.stashed).toBe(true);
    expect(git(d, "branch", "--show-current")).toBe("from-main");
    expect(git(d, "stash", "list")).toMatch(/from-main/);
  });
});
