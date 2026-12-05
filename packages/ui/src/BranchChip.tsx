import { useEffect, useRef, useState } from "react";
import { api, type GitStatus } from "./api.ts";
import { IconFolder, IconGitBranch } from "./lib/icons.ts";

/** Branch name in the chat header. Amber on main, master, trunk, or a detached HEAD. */
export function BranchChip({ chatId, status, busy, onOpenChanges, onChanged }: { chatId: string; status: GitStatus; busy: boolean; onOpenChanges: () => void; onChanged: () => void }) {
  const warn = !!status.detached || !!status.protectedBranch;
  const label = status.detached ? "detached" : status.branch ?? "no branch";
  const dirty = status.files.length + (status.moreFiles ?? 0) > 0;
  const [open, setOpen] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [fresh, setFresh] = useState("");
  const [error, setError] = useState("");
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    api.gitBranches(chatId).then((list) => setNames(list.branches.map((b) => b.name))).catch((e: Error) => setError(e.message));
  }, [open, chatId]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const go = async (fn: () => Promise<unknown>) => {
    setError("");
    try { await fn(); setOpen(false); onChanged(); }
    catch (e) { setError((e as Error).message); }
  };

  return (
    <div className="branch-chip-wrap" ref={box}>
      <button type="button" className={`branch-chip${warn ? " warn" : ""}`} data-testid="branch-chip" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <IconGitBranch className="size-3.5" aria-hidden="true" />
        <span>{label}</span>
        {status.worktree && <IconFolder className="size-3.5" aria-label="Worktree" />}
        {dirty && <span className="dirty-dot" aria-label="Uncommitted changes" />}
      </button>
      {open && (
        <div className="branch-pop" role="dialog" aria-label="Branch actions">
          {error && <p className="notice error" role="alert">{error}</p>}
          <p className="small">Switch</p>
          <ul className="branch-pop-list">
            {names.slice(0, 12).map((name) => (
              <li key={name}><button type="button" className="branch-pop-item" disabled={busy || name === status.branch} onClick={() => void go(() => api.gitSwitch(chatId, { name }))}>{name}</button></li>
            ))}
          </ul>
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (fresh.trim()) void go(() => api.gitStartBranch(chatId, { name: fresh.trim(), carry: true })); }}>
            <input aria-label="New branch from here" value={fresh} maxLength={200} onChange={(e) => setFresh(e.target.value)} />
            <button type="submit" className="btn" disabled={busy || !fresh.trim()}>New branch</button>
          </form>
          <div className="row">
            <button type="button" className="btn" disabled={busy || !fresh.trim()} onClick={() => void go(() => api.gitWorktreeAdd(chatId, { name: fresh.trim() }))}>New worktree</button>
            <button type="button" className="btn" onClick={() => { setOpen(false); onOpenChanges(); }}>Open Changes</button>
          </div>
        </div>
      )}
    </div>
  );
}
