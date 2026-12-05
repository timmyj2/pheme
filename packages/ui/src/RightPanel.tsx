// Adapted from hermes-agent (MIT, Copyright (c) 2025 Nous Research), apps/desktop/src/app/shell/right-sidebar (docked column, bottom tab row) and docs/visual/hermes-reference/right-panel-files.png @ 5688461d (layout only).
import { useState } from "react";
import { ChangesPanel } from "./ChangesPanel.tsx";
import { FilesPanel } from "./FilesPanel.tsx";
import { SectionLabel } from "./components/ui/rail.tsx";
import type { GitStatus, SeqEvent } from "./api.ts";
import { itemsFromEvents } from "./items.ts";
import { TID } from "./testids.ts";

interface Props {
  chatId: string;
  /** The chat's project folder. Its name is the column heading. */
  dir: string | undefined;
  status: GitStatus | null;
  error: string;
  loading: boolean;
  busy: boolean;
  onRefresh: () => void;
  events?: SeqEvent[];
  onOpenChat?: (id: string) => void;
}

/** Docked right column (about 209px): the project's file tree and its Git changes, as two tabs at the bottom. */
export function RightPanel({ chatId, dir, status, error, loading, busy, onRefresh, events = [], onOpenChat }: Props) {
  const [tab, setTab] = useState<"files" | "changes" | "items">("files");
  const name = dir ? dir.split(/[\\/]/).filter(Boolean).pop() ?? dir : "Project";
  const count = (status?.files.length ?? 0) + (status?.moreFiles ?? 0);
  const items = itemsFromEvents(events);
  const tabBtn = (id: "files" | "changes" | "items", label: string) => (
    <button
      role="tab"
      aria-selected={tab === id}
      data-testid={id === "files" ? TID.rightTabFiles : id === "changes" ? TID.rightTabChanges : "right-tab-items"}
      className={`flex flex-1 items-center justify-center gap-1 border-b-2 text-[11px] font-medium uppercase tracking-[0.04em] ${tab === id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
      onClick={() => setTab(id)}
    >
      {label}
    </button>
  );
  return (
    <aside className="flex h-full min-h-0 w-[209px] flex-none flex-col border-l border-border/60 bg-background" aria-label="Right panel" data-testid={TID.rightPanel}>
      <header className="flex h-8 flex-none items-center px-3">
        <SectionLabel className="min-w-0 truncate">
          <span className="truncate" title={dir}>{name}</span>
        </SectionLabel>
      </header>
      <div className="flex min-h-0 flex-1 flex-col" role="tabpanel">
        {tab === "files" ? (
          <FilesPanel chatId={chatId} />
        ) : tab === "changes" ? (
          <ChangesPanel chatId={chatId} dir={dir} status={status} error={error} loading={loading} onRefresh={onRefresh} busy={busy} onOpenChat={onOpenChat} />
        ) : (
          <div className="changes-body" data-testid="items-pane" aria-label="Items">
            <p className="small">Files</p>
            {items.files.length === 0 && <p className="muted small">No files in this chat yet.</p>}
            {items.files.map((f) => <p key={f} className="small">{f}</p>)}
            <p className="small">Links</p>
            {items.links.length === 0 && <p className="muted small">No links in this chat yet.</p>}
            {items.links.map((f) => <p key={f} className="small">{f}</p>)}
            <p className="small">Attachments</p>
            {items.artifacts.length === 0 && <p className="muted small">No attachments in this chat yet.</p>}
            {items.artifacts.map((f) => <p key={f} className="small">{f}</p>)}
          </div>
        )}
      </div>
      <div className="flex h-7 flex-none items-stretch border-t border-border/60" role="tablist" aria-label="Right panel tabs">
        {tabBtn("files", "Files")}
        {tabBtn("changes", count ? `Changes ${count}` : "Changes")}
        {tabBtn("items", "Items")}
      </div>
    </aside>
  );
}
