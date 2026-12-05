import { BranchChip } from "./BranchChip.tsx";
import { BranchSetup } from "./BranchSetup.tsx";
import { ContextMeter } from "./ContextMeter.tsx";
import { useEffect, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { api } from "./api.ts";
import { RightPanel } from "./RightPanel.tsx";
import { ModelControls } from "./components/composer/model-controls.tsx";
import { runningActivity } from "./components/composer/status-stack.tsx";
import { latestTodos } from "./blocks.ts";
import { ProjectBar } from "./ProjectBar.tsx";
import { useGit } from "./useGit.ts";
import { Composer, type ComposerHandle } from "./Composer.tsx";
import { Transcript, copyText } from "./Transcript.tsx";
import { useToast } from "./toast.tsx";
import { useChat } from "./useChat.ts";

interface Props {
  /** null = a new chat that is created when the first message is sent. */
  chatId: string | null;
  /** The folder this chat works in, if one was chosen. */
  projectDir?: string;
  /** This chat's own model (undefined = follows the default) and the default from Settings. */
  model?: string;
  defaultModel: string;
  /** The reasoning effort chosen in Settings or the composer ("" = the model's default). */
  reasoningEffort?: string;
  /** The "Collapse thinking by default" setting. */
  collapseThinking?: boolean;
  /** Ask which branch to use before the first message. Default on. */
  askBranch?: boolean;
  /** Chat title, used to suggest a branch name. */
  chatTitle?: string;
  onReasoningEffort?: (effort: string) => void;
  offline: boolean;
  composerRef: RefObject<ComposerHandle | null>;
  /** Text to send as soon as the chat has loaded (the message that created it). */
  autoSend?: string;
  /** Files that went with that first message. */
  autoFiles?: File[];
  onAutoSent: () => void;
  onCreate: (text: string, files: File[]) => void;
  onChanged: () => void;
  onOpenChat: (id: string) => void;
  onBusy: (busy: boolean) => void;
  /** When the sidebar is hidden, the folder control moves into the top bar so it stays reachable. */
  folderInTop?: boolean;
  /** Refresh shell: approval mode, model and effort sit on the composer's top row. */
  refreshChrome?: boolean;
  autoApprove?: boolean;
  onAutoApprove?: (on: boolean) => void;
}

export function ChatView({ chatId, projectDir: dirProp, model: modelProp, defaultModel, reasoningEffort = "", collapseThinking = false, askBranch = true, chatTitle = "New chat", onReasoningEffort, offline, folderInTop, refreshChrome, autoApprove = false, onAutoApprove, composerRef, autoSend, autoFiles, onAutoSent, onCreate, onChanged, onOpenChat, onBusy }: Props) {
  const toast = useToast();
  const chat = useChat(chatId, { onChange: onChanged, onError: (m) => toast.error(m), onRestore: (text, files) => { composerRef.current?.insert(text); composerRef.current?.addFiles(files); } });
  const sentAuto = useRef(false);
  // The folder shown right away after a change; the chat list catches up on its next refresh.
  const [dirOverride, setDirOverride] = useState<{ dir: string | undefined } | null>(null);
  useEffect(() => { setDirOverride(null); }, [dirProp, chatId]);
  const projectDir = dirOverride ? dirOverride.dir : dirProp;
  const [modelOverride, setModelOverride] = useState<{ model: string | undefined } | null>(null);
  useEffect(() => { setModelOverride(null); }, [modelProp, chatId]);
  const model = modelOverride ? modelOverride.model : modelProp;
  const setModel = async (m: string | null) => {
    if (!chatId) return;
    const meta = await api.patchChat(chatId, { model: m });
    setModelOverride({ model: meta.model });
    onChanged();
  };
  const [panelOpen, setPanelOpen] = useState(() => { try { return localStorage.getItem("pheme-changes-open") === "1"; } catch { return false; } });
  const [folderSlot, setFolderSlot] = useState<HTMLElement | null>(null);
  useEffect(() => { setFolderSlot(document.getElementById("top-right")); }, [chatId, folderInTop]);
  const togglePanel = () => setPanelOpen((o) => { const next = !o; try { localStorage.setItem("pheme-changes-open", next ? "1" : "0"); } catch { /* private mode */ } return next; });
  const git = useGit(chatId, projectDir, panelOpen, chat.busy);
  const [branchAsked, setBranchAsked] = useState(() => { try { return chatId ? localStorage.getItem(`pheme-branch-ask:${chatId}`) === "off" : false; } catch { return false; } });
  const dismissBranch = (nextDir?: string) => {
    try { if (chatId) localStorage.setItem(`pheme-branch-ask:${chatId}`, "off"); } catch { /* private mode */ }
    setBranchAsked(true);
    if (nextDir !== undefined) setDirOverride({ dir: nextDir });
    void git.refresh();
    onChanged();
  };
  const openChanges = () => { if (!panelOpen) togglePanel(); };
  const setDir = async (dir: string | null) => {
    if (!chatId) return;
    const meta = await api.patchChat(chatId, { projectDir: dir });
    setDirOverride({ dir: meta.projectDir });
    onChanged();
  };

  useEffect(() => { onBusy(chat.busy); }, [chat.busy, onBusy]);

  // The first message of a new chat: the chat is created, the route changes, and the message is sent once it has loaded.
  useEffect(() => {
    if (chatId && autoSend && chat.loaded && !sentAuto.current) {
      sentAuto.current = true;
      chat.send(autoSend, autoFiles);
      onAutoSent();
    }
  }, [chatId, autoSend, chat.loaded]);

  const send = (text: string, files: File[] = []) => (chatId ? chat.send(text, files) : onCreate(text, files));
  const controls = (
    <ModelControls model={model} defaultModel={defaultModel} reasoningEffort={reasoningEffort} disabled={chat.busy || offline || !chatId} onModelChange={chatId ? setModel : async () => {}} onEffortChange={(e) => onReasoningEffort?.(e)} />
  );

  const stop = async () => {
    const held = await chat.stop();
    if (held.length) composerRef.current?.insert(held.join("\n"));
  };

  const copy = async (text: string) => {
    if (await copyText(text)) toast.info("Copied");
    else toast.error("Could not copy to the clipboard");
  };

  if (chat.loadError) {
    return (
      <section className="chat">
        <div className="fatal"><h2>{chat.loadError}</h2><button className="btn" onClick={() => onOpenChat("")}>Start a new chat</button></div>
      </section>
    );
  }
  return (
    <section className="chat">
      {chatId && folderSlot && createPortal(
        <ProjectBar compact={folderInTop} dir={projectDir} status={git.status} busy={chat.busy} panelOpen={panelOpen} onTogglePanel={togglePanel} onSetDir={setDir} />,
        folderSlot,
      )}
      <div className="chat-split">
      <div className="chat-col">
      {chatId && git.status?.repo && !git.status.problem && (
        <BranchChip chatId={chatId} status={git.status} busy={chat.busy} onOpenChanges={openChanges} onChanged={() => { void git.refresh(); onChanged(); }} />
      )}
      {chat.live === "reconnecting" && !offline && <div className="banner warn" role="status">Connection lost. Reconnecting…</div>}
      <Transcript
        chatId={chatId}
        events={chat.events}
        streaming={chat.streaming}
        thinking={chat.reasoning}
        collapseThinking={collapseThinking}
        busy={chat.busy}
        loaded={chat.loaded}
        pending={chat.pending}
        onAnswer={chat.answer}
        onCopy={(t) => void copy(t)}
        onRetry={(t) => chat.send(t)}
        onDismissPending={chat.dropPending}
        onResendPending={(p) => { chat.dropPending(p.id); chat.send(p.text); }}
        onSuggest={(t) => composerRef.current?.set(t)}
        onOpenChat={onOpenChat}
      />
      {refreshChrome && autoApprove && (
        <div className="banner warn" data-testid="auto-banner" role="status">
          Auto-approve is on. Pheme will not ask before running commands or editing files.
          <button type="button" className="link" onClick={() => onAutoApprove?.(false)}>Switch to Ask</button>
        </div>
      )}
      {askBranch && !branchAsked && chat.loaded && chatId && projectDir && git.status?.repo && !git.status.problem && git.status.hasCommits && !chat.events.some((e) => e.type === "user") && (
        <BranchSetup chatId={chatId} title={chatTitle} status={git.status} busy={chat.busy} onDone={dismissBranch} />
      )}
      <ContextMeter events={chat.events} />
      <Composer
        ref={composerRef}
        chatId={chatId}
        busy={chat.busy}
        offline={offline}
        queue={chat.queue}
        activity={runningActivity(chat.events)}
        todos={latestTodos(chat.events)}
        git={git.status?.repo ? { branch: git.status.branch ?? "", behind: git.status.behind ?? 0, changed: git.status.files.length + (git.status.moreFiles ?? 0) } : null}
        hasMessages={chat.events.length > 0}
        projectDir={projectDir}
        onSend={send}
        onStop={() => void stop()}
        onRemoveQueued={chat.removeQueued}
        toolbar={refreshChrome ? (
          <>
            <button type="button" className="composer-ghost" aria-pressed={autoApprove} aria-label={autoApprove ? "Approvals: auto" : "Approvals: ask"} title={autoApprove ? "Auto-approve is on" : "Ask before running"} onClick={() => onAutoApprove?.(!autoApprove)}>{autoApprove ? "Auto" : "Ask"}</button>
            <span className="composer-toolbar-end">{controls}</span>
          </>
        ) : undefined}
        extra={refreshChrome ? undefined : (chatId ? controls : undefined)}
      />
      </div>
      {chatId && projectDir && panelOpen && (
        <RightPanel chatId={chatId} dir={projectDir} status={git.status} error={git.error} loading={git.loading} busy={chat.busy} events={chat.events} onOpenChat={onOpenChat} onRefresh={() => { setDirOverride(null); void git.refresh(); onChanged(); }} />
      )}
      </div>
    </section>
  );
}
