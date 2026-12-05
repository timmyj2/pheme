import { useCallback, useEffect, useState } from "react";
import { api } from "./api.ts";

type WorktreeInfo = Awaited<ReturnType<typeof api.gitWorktrees>>["worktrees"][number];

/** Every worktree of this chat's repository, with merge and remove. */
export function WorktreeList({ chatId, currentDir, busy, onOpenChat, onChanged }: { chatId: string; currentDir?: string; busy: boolean; onOpenChat: (id: string) => void; onChanged: () => void }) {
  const [rows, setRows] = useState<WorktreeInfo[]>([]);
  const [base, setBase] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const load = useCallback(async () => {
    try {
      const list = await api.gitWorktrees(chatId);
      setRows(list.worktrees);
      setBase(list.base);
      setError("");
    } catch (e) { setError((e as Error).message); }
  }, [chatId]);
  useEffect(() => { void load(); }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    setWorking(true);
    setError("");
    try { await fn(); await load(); onChanged(); }
    catch (e) { setError((e as Error).message); }
    finally { setWorking(false); }
  };

  const fresh = async (dir: string) => {
    const chat = await api.newChat();
    await api.patchChat(chat.id, { projectDir: dir });
    onOpenChat(chat.id);
  };

  return (
    <section className="worktree-list" data-testid="worktree-list" aria-label="Worktrees">
      <h3>Worktrees <button type="button" className="btn" disabled={working || busy} onClick={() => void run(() => api.gitWorktreePrune(chatId))}>Prune</button></h3>
      {error && <p className="notice error" role="alert">{error}</p>}
      {rows.length === 0 && <p className="muted small">No worktrees yet.</p>}
      <ul>
        {rows.map((row) => (
          <li key={row.path} className="worktree-row">
            <p className="small"><strong>{row.detached ? "detached" : row.branch ?? "no branch"}</strong>{row.main ? " · main folder" : ""}{row.dirty ? ` · ${row.changed} changed` : " · clean"}{row.branch && row.branch !== base ? ` · ${row.ahead} ahead, ${row.behind} behind ${base}` : ""}</p>
            <p className="muted small">{row.path}</p>
            {row.chats.length > 0 && <p className="muted small">Used by {row.chats.map((c) => c.title).join(", ")}</p>}
            <div className="row">
              {row.chats[0] && <button type="button" className="btn" onClick={() => onOpenChat(row.chats[0]!.id)}>Open chat</button>}
              <button type="button" className="btn" disabled={busy} onClick={() => void fresh(row.path)}>New chat here</button>
              {!row.main && currentDir && row.path === currentDir && <button type="button" className="btn" disabled={working || busy} onClick={() => void run(() => api.gitWorktreeMerge(chatId))}>Merge into {base}</button>}
              {!row.main && <button type="button" className="btn" disabled={working || busy} onClick={() => void run(() => api.gitWorktreeRemove(chatId, { path: row.path, stash: row.dirty, deleteBranch: true }))}>{row.dirty ? "Stash and remove" : "Remove"}</button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
