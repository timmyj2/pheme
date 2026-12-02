import { useEffect, useState } from "react";
import { api, type ChatRow, type Job } from "./api.ts";
import { IconBell } from "./lib/icons.ts";

/** Approvals, failed routines and finished background runs, with a count on the rail. */
export function Inbox({ chats, onOpenChat, onOpenJobs }: { chats: ChatRow[]; onOpenChat: (id: string) => void; onOpenJobs: () => void }) {
  const [open, setOpen] = useState(false);
  const [jobs, setJobs] = useState<Job[]>([]);
  useEffect(() => {
    api.jobs().then(setJobs).catch(() => setJobs([]));
  }, [open, chats]);
  const approvals = chats.filter((c) => c.waiting);
  const failed = jobs.filter((j) => j.lastStatus === "error");
  const finished = jobs.filter((j) => j.lastStatus === "ok" && j.lastRunAt);
  const count = approvals.length + failed.length + finished.length;
  return (
    <div className="inbox">
      <button type="button" className="rail-btn" aria-expanded={open} aria-label={count ? `Inbox, ${count} waiting` : "Inbox"} title="Inbox" onClick={() => setOpen((v) => !v)}>
        <IconBell className="size-4" aria-hidden="true" />
        <span>Inbox</span>
        {count > 0 && <span className="rail-count" data-testid="inbox-count">{count > 9 ? "9+" : count}</span>}
      </button>
      {open && (
        <div className="inbox-pop" role="dialog" aria-label="Inbox" data-testid="inbox">
          <p className="small">Approvals</p>
          {approvals.length === 0 && <p className="muted small">None waiting.</p>}
          {approvals.map((c) => <button key={c.id} type="button" className="inbox-row" onClick={() => { setOpen(false); onOpenChat(c.id); }}>{c.title}</button>)}
          <p className="small">Failed routines</p>
          {failed.length === 0 && <p className="muted small">None failed.</p>}
          {failed.map((j) => <button key={j.id} type="button" className="inbox-row" onClick={() => { setOpen(false); onOpenJobs(); }}>{j.name}</button>)}
          <p className="small">Finished runs</p>
          {finished.length === 0 && <p className="muted small">None finished.</p>}
          {finished.map((j) => <button key={j.id} type="button" className="inbox-row" onClick={() => { setOpen(false); onOpenJobs(); }}>{j.name}</button>)}
        </div>
      )}
    </div>
  );
}
