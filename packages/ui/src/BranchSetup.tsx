import { useEffect, useState } from "react";
import { api, type GitStatus } from "./api.ts";
import { IconGitBranch } from "./lib/icons.ts";

function slug(text: string): string {
  const s = text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/g, "");
  return s || "work";
}

/** Shown before the first message when the project folder is a git repo. Sending without a choice stays on the current branch. */
export function BranchSetup({ chatId, title, status, busy, onDone }: { chatId: string; title: string; status: GitStatus; busy: boolean; onDone: (nextDir?: string) => void }) {
  const warn = !!status.detached || !!status.protectedBranch;
  const label = status.detached ? "detached HEAD" : status.branch ?? "no branch";
  const dirty = status.files.length + (status.moreFiles ?? 0);
  const [name, setName] = useState(slug(title));
  const [base, setBase] = useState(status.branch ?? "main");
  const [carry, setCarry] = useState(true);
  const [bases, setBases] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const wait = busy ? "A reply is running. Wait for it to finish, or stop it." : "";

  useEffect(() => {
    api.gitWorktrees(chatId).then((list) => {
      setBase(list.base || status.branch || "main");
      const names = [...new Set(list.worktrees.map((w) => w.branch).filter((n): n is string => !!n))];
      setBases(names);
    }).catch(() => { /* the card still works from the status we already have */ });
  }, [chatId, status.branch]);

  const run = async (fn: () => Promise<void>) => {
    setWorking(true);
    setError("");
    try { await fn(); }
    catch (e) { setError((e as Error).message); }
    finally { setWorking(false); }
  };

  return (
    <section className="branch-setup" data-testid="branch-setup" aria-label="Choose a branch">
      <p className={`branch-setup-name${warn ? " warn" : ""}`}><IconGitBranch className="inline size-4 align-[-2px]" aria-hidden="true" /> {label}</p>
      <p className="small muted">{dirty ? `${dirty} changed file${dirty === 1 ? "" : "s"}` : "Working tree is clean"}{status.upstream ? ` · ${status.ahead ?? 0} ahead, ${status.behind ?? 0} behind ${status.upstream}` : ""}</p>
      {warn && <p className="small warn-text">{status.detached ? "HEAD is detached. A new branch keeps this work off a nameless commit." : `${label} is a shared branch. A new branch keeps this chat off it.`}</p>}
      {error && <p className="notice error" role="alert">{error}</p>}
      <div className="row">
        <button type="button" className="btn" disabled={working} onClick={() => onDone()}>Stay on {label}</button>
      </div>
      <form className="branch-setup-form" onSubmit={(e) => { e.preventDefault(); void run(async () => { await api.gitStartBranch(chatId, { name: name.trim(), base, carry: dirty ? carry : true }); onDone(); }); }}>
        <label className="field">New branch
          <input aria-label="New branch name" value={name} maxLength={200} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">Start from
          <select aria-label="Base branch" value={base} onChange={(e) => setBase(e.target.value)}>
            {(bases.length ? bases : [base]).map((b) => <option key={b} value={b}>{b}{b === status.branch ? " (current)" : ""}</option>)}
          </select>
        </label>
        {dirty > 0 && (
          <div className="row" role="radiogroup" aria-label="Uncommitted changes">
            <label className="check small"><input type="radio" name="carry" checked={carry} onChange={() => setCarry(true)} /> Carry changes</label>
            <label className="check small"><input type="radio" name="carry" checked={!carry} onChange={() => setCarry(false)} /> Stash changes</label>
          </div>
        )}
        <button type="submit" className="btn primary" disabled={working || !!wait || !name.trim()} title={wait}>Create branch</button>
      </form>
      <button type="button" className="btn" disabled={working || !!wait} title={wait} onClick={() => void run(async () => { const created = await api.gitWorktreeAdd(chatId, { name: name.trim() || slug(title), base }); onDone(created.path); })}>New worktree</button>
    </section>
  );
}
