import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { OverlayView } from "./components/overlay/overlay-view.tsx";
import { OverlayBreadcrumb, OverlayMain, OverlayNav, OverlaySplitLayout, type NavGroup } from "./components/overlay/overlay-split-layout.tsx";
import { SettingRow, SettingSelect, SettingsHeading, SettingsPanel, SwitchRow } from "./components/overlay/settings-rows.tsx";
import { formatCombo, matches } from "./keybindings.ts";
import { useBindings } from "./useBindings.ts";
import { IconBell, IconBrain, IconCloudUpload, IconCube, IconKeyboard, IconLock, IconMessage, IconPalette, IconSearch } from "./lib/icons.ts";
import { BackupSetting } from "./BackupSetting.tsx";
import { KeybindingSettings } from "./KeybindingSettings.tsx";
import { NotificationSetting } from "./NotificationSetting.tsx";
import { useUnsaved } from "./unsaved.ts";
import { ConfirmDialog } from "./Dialog.tsx";
import { parseTheme, themeValue, type Mode } from "./themes/presets.ts";
import { api, type BootstrapState, type CuratorState, type MemoryState, type ModelOption, type Settings, type SkillSummary } from "./api.ts";
import { useToast } from "./toast.tsx";
import { ACCENTS, exportLook, importLook, patchLook, readAccent, readDensity, readLook, saveAccent, saveDensity, type AccentId, type BackgroundId, type BubbleStyle, type Look, type MotionChoice, type ReadingWidth } from "./appearance.ts";
import { ThemeGallery } from "./components/appearance/gallery.tsx";
import { readInterface, readShell, saveInterface, saveShell, type InterfaceMode } from "./shell-mode.ts";
import { TID } from "./testids.ts";
import { CapabilitiesTabs } from "./components/page/capabilities-tabs.tsx";
import { PageHeader } from "./components/page/page-header.tsx";
import { SkillCard } from "./components/page/skill-card.tsx";
import { filterSkills, groupSkills, skillCategories } from "./components/page/skill-filter.ts";
import { Input } from "./components/ui/input.tsx";
import { Textarea } from "./components/ui/textarea.tsx";

export function Head({ title, sub }: { title: string; sub?: string }) {
  return (
    <header className="page-head">
      <h2 className="page-title">{title}</h2>
      {sub && <p className="muted">{sub}</p>}
    </header>
  );
}

/** Load something once and on demand; a failed load shows a message with a retry instead of an empty page. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(async () => {
    try {
      setData(await fn());
      setError("");
    } catch (e) {
      setError((e as Error).message);
    }
     
  }, deps);
  useEffect(() => { void reload(); }, [reload]);
  return { data, setData, error, reload };
}

export function LoadError({ error, onRetry }: { error: string; onRetry: () => void }) {
  return <div className="panel" role="alert"><p className="over">Could not load this page: {error}</p><div className="row"><button className="btn" onClick={onRetry}>Try again</button></div></div>;
}

function MemoryList({ label, store, entries, limit, onSaved }: { label: string; store: "memory" | "user"; entries: string[]; limit: number; onSaved: (m: MemoryState) => void }) {
  const toast = useToast();
  const joined = entries.join("\n§\n");
  const [text, setText] = useState(joined);
  const [base, setBase] = useState(joined);
  const dirty = text !== base;
  useUnsaved(dirty);
  // Follow outside changes (the agent writes memory too) unless the user is mid-edit.
  useEffect(() => {
    if (!dirty) { setText(joined); setBase(joined); }
     
  }, [joined]);
  const parsed = text.split("§").map((s) => s.trim()).filter(Boolean);
  const used = parsed.join("\n§\n").length;
  const changedElsewhere = dirty && joined !== base;
  const save = async () => {
    try {
      onSaved(await api.saveMemory(store, parsed));
      toast.info("Saved");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  return (
    <section className="panel">
      <h3>{label}</h3>
      <p className="muted small">Separate entries with a line containing only §.</p>
      <Textarea rows={10} value={text} onChange={(e) => setText(e.target.value)} aria-label={label} />
      <div className="row">
        <span className={used > limit ? "over" : "muted"}>{used.toLocaleString()} / {limit.toLocaleString()} characters</span>
        <button className="btn primary" disabled={used > limit || !dirty} onClick={() => void save()}>Save</button>
        {dirty && <span className="muted small">Unsaved changes</span>}
        {changedElsewhere && <span className="over small">This changed elsewhere. Saving replaces it.</span>}
      </div>
    </section>
  );
}

export function MemoryPage() {
  const { data: m, setData, error, reload } = useLoad(api.memory);
  useEffect(() => {
    const t = setInterval(() => { if (document.visibilityState === "visible") void reload(); }, 5000);
    return () => clearInterval(t);
  }, [reload]);
  return (
    <section className="page">
      <CapabilitiesTabs active="memory" />
      <PageHeader title="Memory" subtitle="Facts Pheme loads into every new chat. The agent can edit these too." />
      {error && !m && <LoadError error={error} onRetry={() => void reload()} />}
      {m && (
        <>
          <MemoryList label="User profile" store="user" entries={m.user} limit={m.userLimit} onSaved={setData} />
          <MemoryList label="Environment and conventions" store="memory" entries={m.memory} limit={m.memoryLimit} onSaved={setData} />
        </>
      )}
    </section>
  );
}

const NEW_SKILL = "---\nname: my-skill\ndescription: Use when ...\n---\n\n## Procedure\n1. \n";

export function SkillsPage({ name, onOpen }: { name: string | null; onOpen: (name: string | null) => void }) {
  const toast = useToast();
  const { data: list, error, reload: reloadList } = useLoad<SkillSummary[]>(api.skills);
  const [curator, setCurator] = useState<CuratorState | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [content, setContent] = useState("");
  const [saved, setSaved] = useState("");
  const [files, setFiles] = useState<string[]>([]);
  const [loadingSkill, setLoadingSkill] = useState(false);
  const [guard, setGuard] = useState<null | (() => void)>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [archiveName, setArchiveName] = useState<string | null>(null);
  const dirty = (isNew || !!name) && content !== saved;
  useUnsaved(dirty);
  const nameRef = useRef(name);
  nameRef.current = name;

  const loadCurator = useCallback(() => { api.curator().then(setCurator).catch(() => {}); }, []);
  useEffect(() => { loadCurator(); }, [loadCurator]);

  // Open the skill named in the URL.
  useEffect(() => {
    if (!name) { if (!isNew) { setContent(""); setSaved(""); setFiles([]); } return; }
    setIsNew(false);
    setLoadingSkill(true);
    api.skill(name).then((s) => {
      if (nameRef.current !== name) return;
      setContent(s.content); setSaved(s.content); setFiles(s.files);
    }).catch((e: Error) => { toast.error(`Could not open "${name}": ${e.message}`); onOpen(null); }).finally(() => setLoadingSkill(false));
     
  }, [name]);

  // Never lose edits silently: switching away with unsaved changes asks first.
  const guarded = (go: () => void) => (dirty ? setGuard(() => go) : go());
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = async () => {
    const target = isNew ? /^name:\s*(\S+)/m.exec(content)?.[1] ?? "" : name ?? "";
    if (!target) { toast.error("Add a name: line to the front matter first."); return; }
    try {
      await api.saveSkill(target, content);
      setSaved(content);
      setIsNew(false);
      toast.info(`Saved "${target}"`);
      await reloadList();
      if (target !== name) onOpen(target);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const all = list ?? [];
  const categories = useMemo(() => skillCategories(list ?? []), [list]);
  const shown = filterSkills(all, query, category);
  const groups = groupSkills(shown, categories, category);
  const editing = !!name || isNew;
  const back = () => guarded(() => { setIsNew(false); onOpen(null); });

  return (
    <section className="page wide">
      <CapabilitiesTabs active="skills" counts={{ skills: list?.length }} />
      {editing ? (
        <>
          <PageHeader
            title={isNew ? "New skill" : name ?? ""}
            subtitle="Reusable procedures. Pheme writes these after long tasks; you can edit them."
            actions={<button className="btn" onClick={back}>All skills</button>}
          />
          <div className="panel grow">
            <Textarea rows={18} className="font-mono" value={content} disabled={loadingSkill} onChange={(e) => setContent(e.target.value)} aria-label="Skill content" />
            {files.length > 1 && <p className="muted small">Files: {files.join(", ")}</p>}
            <div className="row">
              <button className="btn primary" disabled={!dirty} onClick={() => void save()}>Save</button>
              {!isNew && <button className="btn danger" onClick={() => setArchiveName(name)}>Archive</button>}
              {dirty && <span className="muted small">Unsaved changes</span>}
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="page-head flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="m-0 text-[22px] font-semibold">Skills</h2>
              <p className="muted mt-1 text-[13px]">Reusable procedures. Pheme writes these after long tasks; you can edit them.</p>
            </div>
            <button className="btn" onClick={() => guarded(() => { setIsNew(true); setContent(NEW_SKILL); setSaved(""); setFiles([]); onOpen(null); })}>New skill</button>
          </div>
          <div className="mx-6 mb-3 flex h-10 items-center gap-2 rounded-[6px] border border-(--ui-stroke-secondary) bg-(--ui-bg-card) px-3">
            <IconSearch className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="rounded-[3px] bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">Skills</span>
            <Input className="h-full border-0 bg-transparent px-0 focus-visible:ring-0" aria-label="Search skills" placeholder="Search skills by name or description" value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {categories.length > 0 && (
            <div role="group" aria-label="Filter skills by category" className="mx-6 mb-6 flex flex-wrap gap-1.5">
              {["All", ...categories].map((c) => (
                <button key={c} type="button" aria-pressed={category === c} onClick={() => setCategory(c)}
                  className={`h-7 rounded-[4px] border px-3 text-[13px] ${category === c ? "border-primary bg-primary text-primary-foreground" : "border-(--ui-stroke-secondary) text-muted-foreground hover:text-foreground"}`}>
                  {c === "All" ? "All" : c.charAt(0).toUpperCase() + c.slice(1)}
                </button>
              ))}
            </div>
          )}
          {error && !list && <div className="mx-6"><LoadError error={error} onRetry={() => void reloadList()} /></div>}
          {list && list.length === 0 && <p className="muted mx-6 text-[13px]">No skills yet. Pheme writes one after a long task, or press New skill.</p>}
          {list && list.length > 0 && shown.length === 0 && <p className="muted mx-6 text-[13px]">No skill matches “{query}”.</p>}
          {groups.map((g) => (
            <section key={g.title} className="mx-6 mb-8" aria-label={g.title}>
              <h3 className="m-0 text-[20px] font-semibold">{g.title}</h3>
              <p className="muted mt-1 mb-4 text-[13px]">{g.items.length} {g.items.length === 1 ? "skill" : "skills"}</p>
              <div className="grid gap-3 [grid-template-columns:repeat(auto-fill,minmax(14rem,1fr))]">
                {g.items.map((s) => (
                  <SkillCard key={s.name} skill={s} onOpen={() => guarded(() => { setIsNew(false); onOpen(s.name); })} onArchive={() => setArchiveName(s.name)} />
                ))}
              </div>
            </section>
          ))}
          <div className="panel mx-6 mb-6">
            <h3>Skill curator</h3>
            <p className="muted small">Every few days Pheme merges overlapping skills and archives ones that have not been used for a long time. Nothing is ever deleted; archived skills stay in the skills/.archive folder.</p>
            <div className="row">
              <button className="btn" disabled={curator?.running} onClick={() => { void api.runCurator().then(() => setTimeout(() => { loadCurator(); void reloadList(); }, 1500)).catch((e: Error) => toast.error(e.message)); }}>{curator?.running ? "Running…" : "Run curator now"}</button>
              <span className="muted small">{curator?.lastRunAt ? `Last run ${new Date(curator.lastRunAt).toLocaleString()}` : "Has not run yet"}</span>
            </div>
            {curator && curator.report.length > 0 && <ul className="small">{curator.report.map((l, i) => <li key={i}>{l}</li>)}</ul>}
          </div>
        </>
      )}
      {guard && <ConfirmDialog title="Discard unsaved changes?" body="You have edits to this skill that are not saved." confirmLabel="Discard" danger onConfirm={() => { const g = guard; setGuard(null); g(); setSaved(content); }} onClose={() => setGuard(null)} />}
      {archiveName && (
        <ConfirmDialog
          title={`Archive "${archiveName}"?`}
          body="The skill moves to the archive folder and Pheme stops using it. Nothing is deleted."
          confirmLabel="Archive"
          danger
          onConfirm={() => { const target = archiveName; api.archiveSkill(target).then(() => { toast.info(`Archived "${target}"`); if (target === nameRef.current) onOpen(null); void reloadList(); }).catch((e: Error) => toast.error(e.message)); }}
          onClose={() => setArchiveName(null)}
        />
      )}
    </section>
  );
}

/** Limits the server enforces; the field explains them instead of silently snapping back. */
export const SETTING_RANGES: Partial<Record<keyof Settings, [number, number]>> = {
  skillReviewMinToolSteps: [1, 1000],
  memoryReviewEveryUserMessages: [1, 1000],
  memoryLimit: [100, 100000],
  userLimit: [100, 100000],
  curatorEveryDays: [1, 3650],
  curatorStaleDays: [1, 3650],
};

// Adapted from hermes-agent (MIT, Copyright (c) 2025 Nous Research), apps/desktop/src/app/settings/index.tsx (layout, search pill, breadcrumb) @ 5688461d
export function NumberField({ label, value, range, onCommit }: { label: string; value: number; range: [number, number]; onCommit: (n: number) => Promise<void> | void }) {
  const [text, setText] = useState(String(value));
  const [err, setErr] = useState("");
  const id = useId();
  useEffect(() => { setText(String(value)); setErr(""); }, [value]);
  const commit = async () => {
    const n = Number(text);
    if (text.trim() === "" || !Number.isInteger(n) || n < range[0] || n > range[1]) {
      setErr(`Enter a whole number from ${range[0].toLocaleString()} to ${range[1].toLocaleString()}.`);
      return;
    }
    setErr("");
    if (n !== value) await onCommit(n);
  };
  return (
    <SettingRow
      control={
        <input
          aria-invalid={!!err}
          className="settings-number"
          id={id}
          inputMode="numeric"
          onBlur={() => void commit()}
          onChange={(e) => { setText(e.target.value); setErr(""); }}
          onKeyDown={(e) => { if (e.key === "Enter") void commit(); else if (e.key === "Escape") { setText(String(value)); setErr(""); } }}
          value={text}
        />
      }
      id={id}
      title={label}
      below={err ? <span className="over small" role="alert">{err}</span> : undefined}
    />
  );
}

/** The left rail. Each leaf is a settings page; a group with children expands to its sub-pages. */
const NAV: NavGroup[] = [
  { id: "model", label: "Model", icon: IconCube, children: [{ id: "model-main", label: "Main model" }, { id: "model-review", label: "Review model" }] },
  { id: "chat", label: "Chat", icon: IconMessage },
  { id: "appearance", label: "Appearance", icon: IconPalette },
  { id: "notifications", label: "Notifications", icon: IconBell },
  { id: "shortcuts", label: "Keyboard shortcuts", icon: IconKeyboard },
  { id: "backup", label: "Backup & transfer", icon: IconCloudUpload },
  { id: "safety", label: "Safety", icon: IconLock },
  { id: "loops", label: "Learning loops", icon: IconBrain },
];

function crumbs(page: string): { group?: string; leaf: string } {
  for (const g of NAV) {
    if (g.id === page) return { leaf: g.label };
    const child = g.children?.find((c) => c.id === page);
    if (child) return { group: g.label, leaf: child.label };
  }
  return { leaf: "Settings" };
}

export function SettingsPage({ state, onChange, onClose }: { state: BootstrapState; onChange: (s: Settings) => void; onClose: () => void }) {
  const toast = useToast();
  const keys = useBindings();
  const { data: models } = useLoad<ModelOption[]>(api.models);
  const s = state.settings;
  const set = async (patch: Partial<Settings>) => {
    try {
      onChange(await api.settings(patch));
    } catch (e) {
      toast.error(`Could not save: ${(e as Error).message}`);
    }
  };
  const num = (k: keyof Settings, label: string) => <NumberField label={label} value={s[k] as number} range={SETTING_RANGES[k]!} onCommit={(n) => set({ [k]: n })} />;
  const cur = parseTheme(s.theme);
  const theme = cur.theme;
  const modes: Mode[] = ["system", ...(theme.light ? ["light" as const] : []), ...(theme.dark ? ["dark" as const] : [])];
  const list = models ?? [];

  const [page, setPage] = useState("model-main");
  // Search: any word typed shows every group whose text contains all the words (across pages). An empty box shows the open page.
  const [find, setFind] = useState("");
  const [shown, setShown] = useState(-1);
  const body = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const query = find.trim();
  useLayoutEffect(() => {
    const words = find.toLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;
    body.current?.querySelectorAll<HTMLElement>(`[data-testid="${TID.settingsPanel}"]`).forEach((el) => {
      const hit = words.length > 0 ? words.every((w) => (el.textContent ?? "").toLowerCase().includes(w)) : el.dataset.page === page;
      el.hidden = !hit;
      if (hit) visible++;
    });
    setShown((n) => (n === visible ? n : visible));
  });
  // The palette combo (Ctrl/Cmd+K) focuses this search box while settings is open, instead of opening the palette over it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!matches(e, keys.palette)) return;
      e.preventDefault();
      e.stopPropagation();
      search.current?.focus();
      search.current?.select();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [keys]);

  const searchPill = (
    <label className="settings-overlay flex h-7 items-center gap-1.5 rounded-full border border-(--ui-stroke-secondary) bg-(--ui-chat-surface-background) px-2.5 text-(--ui-text-tertiary) shadow-sm transition-colors duration-100 hover:transition-none focus-within:text-foreground">
      <IconSearch aria-hidden="true" className="size-3" />
      <input
        aria-label="Search settings"
        className="settings-search w-24 bg-transparent text-xs text-foreground outline-none placeholder:text-(--ui-text-tertiary)"
        onChange={(e) => setFind(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Escape" && find) { e.preventDefault(); setFind(""); } }}
        placeholder="Search"
        ref={search}
        type="search"
        value={find}
      />
      <kbd className="rounded border border-(--ui-stroke-secondary) px-1 font-mono text-[0.625rem] leading-4">{formatCombo(keys.palette)}</kbd>
    </label>
  );
  const crumb = query ? { leaf: "Search results" } : crumbs(page);

  return (
    <OverlayView edgeBadge={searchPill} label="Settings" onClose={onClose} closeLabel="Close settings">
      <OverlaySplitLayout>
        <OverlayNav
          groups={NAV}
          label="Settings sections"
          onSelect={(id) => { setPage(id); setFind(""); }}
          selected={page}
        />
        <OverlayMain>
          <OverlayBreadcrumb group={crumb.group} leaf={crumb.leaf} root="Settings" />
          {query && shown === 0 && <p className="mb-3 text-xs text-(--ui-text-tertiary)" role="status">No settings match “{query}”.</p>}
          <div className="flex flex-col" ref={body}>
            <SettingsPanel page="model-main">
              <SettingRow
                control={<SettingSelect id="chat-model" label="Chat model" onChange={(v) => void set({ model: v })} value={s.model}>
                  {[{ id: "auto", name: "Auto" }, ...list.filter((m) => m.id !== "auto")].map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </SettingSelect>}
                description="Used for new chats. Use the model picker in the composer to change one chat."
                id="chat-model"
                title="Chat model"
              />
              <p className="text-xs text-(--ui-text-tertiary)">Usage so far: {state.usage.turns} chat turns, {state.usage.reviews} background reviews, {state.usage.toolSteps} tool steps.</p>
            </SettingsPanel>
            <SettingsPanel page="model-review">
              <SettingsHeading>Review model</SettingsHeading>
              <SettingRow
                control={<SettingSelect id="review-model" label="Background review model" onChange={(v) => void set({ reviewModel: v })} value={s.reviewModel}>
                  <option value="">Cheapest available</option>
                  {list.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </SettingSelect>}
                description="Runs skill and memory reviews in the background."
                id="review-model"
                title="Background review model"
              />
            </SettingsPanel>
            <SettingsPanel page="chat">
              <SettingsHeading>Chat</SettingsHeading>
              <SettingRow
                control={<SettingSelect id="text-size" label="Text size" onChange={(v) => { const n = Number(v); try { localStorage.setItem("pheme-text-scale", String(n)); } catch { /* private mode */ } document.documentElement.style.setProperty("--chat-text-scale", String(n / 100)); }} value={typeof localStorage === "undefined" ? "110" : (localStorage.getItem("pheme-text-scale") || "110")}>
                  <option value="80">Smaller</option>
                  <option value="90">Small</option>
                  <option value="100">Normal</option>
                  <option value="110">Default</option>
                  <option value="125">Larger</option>
                </SettingSelect>}
                id="text-size"
                title="Text size"
                description="Scales the chat text."
              />
              <SwitchRow
                checked={typeof localStorage !== "undefined" && localStorage.getItem("pheme-wallpaper") === "1"}
                description="Off unless you turn it on."
                label="Soft background behind the chat"
                onChange={(on) => { try { localStorage.setItem("pheme-wallpaper", on ? "1" : "0"); } catch { /* private mode: this tab still shows it */ } document.documentElement.classList.toggle("wallpaper", on); }}
              />
              <SwitchRow
                checked={s.collapseThinking}
                description="No live preview while the model reasons. The finished thinking stays collapsed."
                label="Collapse thinking by default"
                onChange={(on) => void set({ collapseThinking: on })}
              />
            </SettingsPanel>
            <SettingsPanel page="appearance">
              <SettingsHeading>Appearance</SettingsHeading>
              <SettingRow
                id="theme"
                title="Theme"
                description="Each card is drawn in that theme's own colours. Solarized is one of them."
                below={<ThemeGallery mode={cur.mode} value={theme.name} onPick={(v) => void set({ theme: v })} />}
              />
              <SettingRow
                control={<SettingSelect id="mode" label="Mode" onChange={(v) => void set({ theme: themeValue(theme.name, v as Mode) })} value={modes.includes(cur.mode) ? cur.mode : "system"}>
                  {modes.map((m) => <option key={m} value={m}>{m === "system" ? "Match system" : m[0]!.toUpperCase() + m.slice(1)}</option>)}
                </SettingSelect>}
                description={!theme.light || !theme.dark ? `This theme has only one ${theme.dark ? "dark" : "light"} palette.` : undefined}
                id="mode"
                title="Mode"
              />
              <AccentRow />
              <DensityRow />
              <LayoutRow onWhatMoved={() => window.dispatchEvent(new Event("pheme-what-moved"))} />
              <LookExtras />
            </SettingsPanel>
            <SettingsPanel page="notifications">
              <NotificationSetting />
            </SettingsPanel>
            <SettingsPanel page="shortcuts">
              <KeybindingSettings />
            </SettingsPanel>
            <SettingsPanel page="backup">
              <BackupSetting />
            </SettingsPanel>
            <SettingsPanel page="safety">
              <SettingsHeading>Permissions</SettingsHeading>
              <SwitchRow
                checked={s.autoApproveAll}
                below={s.autoApproveAll ? <p className="over text-xs">Pheme will run commands and edit files without showing an approval card.</p> : undefined}
                label="Auto-approve all (shell commands and file edits run without asking)"
                onChange={(on) => void set({ autoApproveAll: on })}
              />
            </SettingsPanel>
            <SettingsPanel page="loops">
              <SettingsHeading>Learning loops</SettingsHeading>
              <SwitchRow
                checked={s.loopsEnabled}
                label="Review chats in the background to improve skills and memory (uses extra Copilot requests)"
                onChange={(on) => void set({ loopsEnabled: on })}
              />
              {num("skillReviewMinToolSteps", "Skill review after a turn with at least this many tool steps")}
              {num("memoryReviewEveryUserMessages", "Memory review every this many user messages")}
              <SwitchRow
                checked={s.curatorEnabled}
                label="Skill curator: periodically merge overlapping skills and archive unused ones"
                onChange={(on) => void set({ curatorEnabled: on })}
              />
              {num("curatorEveryDays", "Curator runs every this many days")}
              {num("curatorStaleDays", "Archive skills unused for this many days")}
              {num("memoryLimit", "Memory limit (characters)")}
              {num("userLimit", "User profile limit (characters)")}
            </SettingsPanel>
          </div>
        </OverlayMain>
      </OverlaySplitLayout>
    </OverlayView>
  );
}

function AccentRow() {
  const [id, setId] = useState(readAccent);
  const [hex, setHex] = useState(readLook().customAccent);
  return (
    <SettingRow
      id="accent"
      title="Accent"
      description="Eight colours, or your own #rrggbb. Theme's own leaves the palette you picked above."
      below={
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Accent color">
          <button type="button" role="radio" aria-checked={id === ""} className={`h-7 rounded border px-2 text-[12px] ${id === "" ? "border-primary" : "border-border"}`} onClick={() => { saveAccent(""); setId(""); }}>Theme</button>
          {ACCENTS.map((a) => (
            <button key={a.id} type="button" role="radio" aria-checked={id === a.id} aria-label={a.label} title={a.label} className="size-7 rounded-full border-2" style={{ background: a.color, borderColor: id === a.id ? "var(--dt-foreground)" : "transparent" }} onClick={() => { saveAccent(a.id as AccentId); setId(a.id); }} />
          ))}
          <input aria-label="Custom accent colour" className="h-7 w-24 rounded border px-2 text-[12px]" value={hex} onChange={(e) => setHex(e.target.value)} onBlur={() => { if (/^#[0-9a-fA-F]{6}$/.test(hex)) { patchLook({ accent: "custom", customAccent: hex }); setId(""); } }} />
        </div>
      }
    />
  );
}

function DensityRow() {
  const [density, setDensity] = useState(readDensity);
  return (
    <SettingRow
      id="density"
      title="Spacing"
      description="Comfortable is the normal layout. Compact tightens the chrome."
      control={
        <div className="flex gap-1" role="radiogroup" aria-label="Spacing">
          {(["comfortable", "compact"] as const).map((d) => (
            <button key={d} type="button" role="radio" aria-checked={density === d} className={`h-8 rounded border px-3 text-[13px] capitalize ${density === d ? "border-primary bg-primary/15" : "border-border"}`} onClick={() => { saveDensity(d); setDensity(d); }}>{d}</button>
          ))}
        </div>
      }
    />
  );
}

function LookExtras() {
  const [look, setLook] = useState(readLook);
  const [note, setNote] = useState("");
  const set = (patch: Parameters<typeof patchLook>[0]) => setLook(patchLook(patch));
  const file = (text: string) => {
    const r = importLook(text);
    setNote(r.ok ? "Imported." : r.error);
    if (r.ok) setLook(readLook());
  };
  return (
    <>
      <SettingRow id="radius" title="Corners" description="Sharp, soft or round." control={
        <input id="radius" aria-label="Corner radius" type="range" min={0} max={20} value={look.radius} onChange={(e) => set({ radius: Number(e.target.value) })} />
      } />
      <SettingRow id="width" title="Reading width" control={
        <select id="width" aria-label="Reading width" value={look.width} onChange={(e) => set({ width: e.target.value as ReadingWidth })}>
          <option value="narrow">Narrow</option><option value="comfortable">Comfortable</option><option value="wide">Wide</option><option value="full">Full</option>
        </select>
      } />
      <SettingRow id="bubbles" title="Message style" control={
        <select id="bubbles" aria-label="Message style" value={look.bubbles} onChange={(e) => set({ bubbles: e.target.value as BubbleStyle })}>
          <option value="solid">Solid</option><option value="soft">Soft</option><option value="outline">Outline</option><option value="flat">Flat</option>
        </select>
      } />
      <SettingRow id="motion" title="Motion" description="Reduced keeps colour changes and drops travel." control={
        <select id="motion" aria-label="Motion" value={look.motion} onChange={(e) => set({ motion: e.target.value as MotionChoice })}>
          <option value="auto">Match system</option><option value="reduced">Reduced</option><option value="full">Full</option>
        </select>
      } />
      <SettingRow id="background" title="Background" description="Original patterns. Nothing is uploaded." control={
        <select id="background" aria-label="Background" value={look.background} onChange={(e) => set({ background: e.target.value as BackgroundId })}>
          <option value="none">None</option><option value="gradient">Gradient</option><option value="aurora">Aurora</option><option value="lattice">Lattice</option><option value="spotlight">Spotlight</option><option value="paper">Paper grain</option>
        </select>
      } />
      <SettingRow id="font" title="Interface font" control={
        <select id="font" aria-label="Interface font" value={look.uiFont} onChange={(e) => set({ uiFont: e.target.value as Look["uiFont"] })}>
          <option value="system">System</option><option value="readable">Readable</option><option value="serif">Serif</option>
        </select>
      } />
      <SettingRow id="transparency" title="Transparency" control={
        <button type="button" className="btn" aria-pressed={look.reduceTransparency} onClick={() => set({ reduceTransparency: !look.reduceTransparency })}>{look.reduceTransparency ? "Reduced" : "Normal"}</button>
      } />
      <SettingRow id="looks" title="Looks" description="One click sets several choices. Undo by picking Theme's own accent and None for the background." below={
        <div className="flex flex-wrap gap-1">
          <button type="button" className="btn" onClick={() => set({ accent: "", density: "comfortable", bubbles: "solid", background: "none", radius: 8, width: "comfortable" })}>Pheme classic</button>
          <button type="button" className="btn" onClick={() => set({ bubbles: "flat", width: "narrow", background: "none", density: "compact" })}>Focus</button>
          <button type="button" className="btn" onClick={() => set({ uiFont: "serif", width: "comfortable", background: "paper", density: "spacious" })}>Paper</button>
          <button type="button" className="btn" onClick={() => set({ bubbles: "flat", uiFont: "system", radius: 2, density: "compact", background: "none" })}>Terminal</button>
        </div>
      } />
      <SettingRow id="theme-file" title="Theme file" description="Import a small JSON file with light or dark #rrggbb colours. Nothing is sent anywhere." below={
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            <button type="button" className="btn" onClick={() => void navigator.clipboard?.writeText(exportLook())}>Copy appearance</button>
            <button type="button" className="btn" onClick={() => file(JSON.stringify({ "pheme-theme": 1, name: "Sample", dark: { background: "#111111", foreground: "#f5f5f5", accent: "#119a63" } }))}>Try a sample</button>
          </div>
          <textarea aria-label="Paste a theme file" rows={3} placeholder='{"pheme-theme":1,"name":"Mine","dark":{"background":"#111111","foreground":"#ffffff","accent":"#119a63"}}' onBlur={(e) => { if (e.target.value.trim()) file(e.target.value); }} />
          {note && <p className="small" role="status">{note}</p>}
        </div>
      } />
    </>
  );
}

function InterfaceButtons() {
  const [mode, setMode] = useState<InterfaceMode>(readInterface);
  const pick = (next: InterfaceMode) => { saveInterface(next); setMode(next); };
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Interface mode">
      <button type="button" role="radio" aria-checked={mode === "simple"} className="btn" onClick={() => pick("simple")}>Simple</button>
      <button type="button" role="radio" aria-checked={mode === "advanced"} className="btn" onClick={() => pick("advanced")}>Advanced</button>
    </div>
  );
}

function LayoutRow({ onWhatMoved }: { onWhatMoved: () => void }) {
  const [shell, setShell] = useState(readShell);
  return (
    <SettingRow
      id="layout"
      title="Layout"
      description="The previous layout is the one from before this refresh. Your chats stay where they are."
      control={
        <div className="flex flex-wrap gap-1">
          <button type="button" className="btn" onClick={() => { const next = shell === "refresh" ? "classic" : "refresh"; saveShell(next); setShell(next); }}>{shell === "refresh" ? "Use the previous layout" : "Use the new layout"}</button>
          <button type="button" className="btn" onClick={onWhatMoved}>What moved</button>
          <InterfaceButtons />
        </div>
      }
    />
  );
}
