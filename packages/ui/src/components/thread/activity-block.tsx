// Adapted from beUI (MIT, Copyright (c) 2026 Saurabh Chauhan), activity status.
// One block per assistant turn: a live shimmering line while work is happening, then a one-line summary.
import { useEffect, useState, type ReactNode } from "react";
import { DisclosureCaret } from "../ui/disclosure-caret.tsx";
import { formatDuration } from "./turns.ts";

export function ActivityBlock({ live, status, summary, children }: { live: boolean; status: string; summary: string; children: ReactNode }) {
  const log = typeof document !== "undefined" && document.documentElement.dataset.transcript === "log";
  const [open, setOpen] = useState(live || log);
  const [since] = useState(() => Date.now());
  const [now, setNow] = useState(since);
  useEffect(() => { if (live) setOpen(true); }, [live]);
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [live]);
  return (
    <div className="activity" data-testid="activity-block" data-live={live ? "true" : "false"}>
      <button type="button" className="activity-head" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className={live ? "activity-status activity-live" : "activity-status"} role="status">{live ? status : summary}</span>
        {live && <span className="working-timer">{formatDuration(now - since)}</span>}
        <DisclosureCaret open={open} className="activity-caret" size="0.7rem" />
      </button>
      {(open || log) && <div className="activity-body">{children}</div>}
    </div>
  );
}
