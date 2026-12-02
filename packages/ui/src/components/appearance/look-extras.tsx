import { useEffect, useState } from "react";
import { SettingRow } from "../overlay/settings-rows.tsx";
import {
  canUndoLook, exportLook, FONT_SCALES, importLook, pairContrast, patchLook, readLook, SYNTAX_CHOICES, tunedForeground, undoLook,
  type BackgroundId, type BubbleStyle, type CodeFont, type CustomTheme, type FontScale, type LineHeight, type Look, type MotionChoice, type ReadingWidth, type UiFont,
} from "../../appearance.ts";
import { clearBackground, saveBackgroundBlob } from "../../appearance-image.ts";

const FONTS: { id: UiFont; label: string }[] = [
  { id: "system", label: "System" },
  { id: "readable", label: "Readable" },
  { id: "serif", label: "Serif" },
  { id: "mono", label: "JetBrains Mono" },
];

function useLook(): [Look, (patch: Partial<Look>) => void] {
  const [look, setLook] = useState(readLook);
  useEffect(() => {
    const sync = () => setLook(readLook());
    window.addEventListener("pheme-look", sync);
    return () => window.removeEventListener("pheme-look", sync);
  }, []);
  return [look, (patch) => setLook(patchLook(patch))];
}

export function LookExtras() {
  const [look, set] = useLook();
  const [note, setNote] = useState("");
  const [undoable, setUndoable] = useState(canUndoLook);
  const file = (text: string) => {
    const r = importLook(text);
    setNote(r.ok ? "Imported." : r.error);
    if (r.ok) { setUndoable(canUndoLook()); }
  };
  const change = (patch: Partial<Look>) => { set(patch); setUndoable(true); };
  return (
    <>
      <SettingRow id="radius" title="Corners" description="Sharp, soft or round." control={
        <input id="radius" aria-label="Corner radius" type="range" min={0} max={20} value={look.radius} onChange={(e) => change({ radius: Number(e.target.value) })} />
      } />
      <SettingRow id="width" title="Reading width" control={
        <select id="width" aria-label="Reading width" value={look.width} onChange={(e) => change({ width: e.target.value as ReadingWidth })}>
          <option value="narrow">Narrow</option><option value="comfortable">Comfortable</option><option value="wide">Wide</option><option value="full">Full</option>
        </select>
      } />
      <SettingRow id="bubbles" title="Message style" control={
        <select id="bubbles" aria-label="Message style" value={look.bubbles} onChange={(e) => change({ bubbles: e.target.value as BubbleStyle })}>
          <option value="solid">Solid</option><option value="soft">Soft</option><option value="outline">Outline</option><option value="flat">Flat</option>
        </select>
      } />
      <SettingRow id="motion" title="Motion" description="Reduced keeps colour changes and drops travel." control={
        <select id="motion" aria-label="Motion" value={look.motion} onChange={(e) => change({ motion: e.target.value as MotionChoice })}>
          <option value="auto">Match system</option><option value="reduced">Reduced</option><option value="full">Full</option>
        </select>
      } />
      <SettingRow id="background" title="Background" description="Original patterns, or a picture stored only in this browser." control={
        <select id="background" aria-label="Background" value={look.background} onChange={(e) => change({ background: e.target.value as BackgroundId })}>
          <option value="none">None</option><option value="gradient">Gradient</option><option value="aurora">Aurora</option><option value="lattice">Lattice</option><option value="spotlight">Spotlight</option><option value="paper">Paper grain</option>
        </select>
      } />
      <SettingRow id="type" title="Typography" description="Interface, chat and code can use different faces. JetBrains Mono is included with Pheme; the others use fonts already on this computer." below={
        <div className="flex flex-col gap-2">
          <label className="small">Interface
            <select aria-label="Interface font" className="ml-2" value={look.uiFont} onChange={(e) => change({ uiFont: e.target.value as UiFont })}>
              {FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
          <label className="small">Chat
            <select aria-label="Chat font" className="ml-2" value={look.chatFont} onChange={(e) => change({ chatFont: e.target.value as UiFont })}>
              {FONTS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
            </select>
          </label>
          <label className="small">Code
            <select aria-label="Code font" className="ml-2" value={look.codeFont} onChange={(e) => change({ codeFont: e.target.value as CodeFont })}>
              <option value="jetbrains">JetBrains Mono</option>
              <option value="system">System mono</option>
            </select>
          </label>
          <label className="small">Size
            <select aria-label="Font scale" className="ml-2" value={look.fontScale} onChange={(e) => change({ fontScale: e.target.value as FontScale })}>
              {FONT_SCALES.map((n) => <option key={n} value={n}>{n}%</option>)}
            </select>
          </label>
          <label className="small">Line height
            <select aria-label="Line height" className="ml-2" value={look.lineHeight} onChange={(e) => change({ lineHeight: e.target.value as LineHeight })}>
              <option value="tight">Tight</option><option value="normal">Normal</option><option value="relaxed">Relaxed</option>
            </select>
          </label>
          <p className="md" data-testid="type-sample" style={{ fontFamily: "var(--chat-font)" }}>Chat sample. The quick brown fox jumps over the lazy dog.</p>
          <p className="small" style={{ fontFamily: "var(--code-font)" }}>code sample: const answer = 42;</p>
        </div>
      } />
      <SettingRow id="transcript" title="Transcript" description="Log is one row per tool call. Cards keep the diff and the shell result." control={
        <select id="transcript" aria-label="Transcript style" value={look.transcript} onChange={(e) => change({ transcript: e.target.value as Look["transcript"] })}>
          <option value="cards">Cards</option>
          <option value="log">Compact log</option>
        </select>
      } />
      <SettingRow id="syntax" title="Code colours" description="A small set of token colours. The theme's own colours stay available." control={
        <select id="syntax" aria-label="Code colours" value={look.codeTheme} onChange={(e) => change({ codeTheme: e.target.value as Look["codeTheme"] })}>
          {SYNTAX_CHOICES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
      } />
      <SettingRow id="transparency" title="Transparency" description="Reduced turns off blur and keeps panels solid." control={
        <button type="button" className="btn" aria-pressed={look.reduceTransparency} onClick={() => change({ reduceTransparency: !look.reduceTransparency })}>{look.reduceTransparency ? "Reduced" : "Normal"}</button>
      } />
      <SettingRow id="contrast-mode" title="Contrast" description="High contrast uses the text colour for borders and muted labels." control={
        <button type="button" className="btn" aria-pressed={look.contrast === "increased"} onClick={() => change({ contrast: look.contrast === "increased" ? "normal" : "increased" })}>{look.contrast === "increased" ? "High" : "Normal"}</button>
      } />
      <SettingRow id="picture" title="Picture background" description="PNG, JPEG or WebP, up to 1.5 MB. It stays in this browser." below={
        <div className="flex flex-col gap-2">
          <input aria-label="Background picture" type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            if (f.size > 1_500_000) { setNote("That picture is over 1.5 MB."); return; }
            void saveBackgroundBlob(f).then((url) => {
              if (!url) { setNote("Use a PNG, JPEG or WebP."); return; }
              change({ hasImage: true });
              setNote("Picture saved on this device.");
            });
          }} />
          <label className="small">Picture strength
            <input aria-label="Picture strength" type="range" min={0} max={80} value={look.imageOpacity} onChange={(e) => change({ imageOpacity: Number(e.target.value) })} />
          </label>
          <label className="small">Blur
            <input aria-label="Background blur" type="range" min={0} max={40} value={look.blur} onChange={(e) => change({ blur: Number(e.target.value) })} />
          </label>
          <label className="small">Panel transparency
            <input aria-label="Panel transparency" type="range" min={40} max={100} value={look.panelAlpha} onChange={(e) => change({ panelAlpha: Number(e.target.value) })} />
          </label>
          {look.hasImage && <button type="button" className="btn" onClick={() => { void clearBackground(); change({ hasImage: false }); }}>Remove picture</button>}
        </div>
      } />
      <ThemeStudio onChange={() => setUndoable(true)} />
      <SettingRow id="looks" title="Looks" description="One click sets several choices." below={
        <div className="flex flex-wrap gap-1">
          <button type="button" className="btn" onClick={() => change({ accent: "", density: "comfortable", bubbles: "solid", background: "none", radius: 8, width: "comfortable" })}>Pheme classic</button>
          <button type="button" className="btn" onClick={() => change({ bubbles: "flat", width: "narrow", background: "none", density: "compact" })}>Focus</button>
          <button type="button" className="btn" onClick={() => change({ uiFont: "serif", chatFont: "serif", width: "comfortable", background: "paper", density: "spacious", lineHeight: "relaxed" })}>Paper</button>
          <button type="button" className="btn" onClick={() => change({ bubbles: "flat", uiFont: "mono", chatFont: "mono", codeFont: "jetbrains", radius: 2, density: "compact", background: "none" })}>Terminal</button>
          <button type="button" className="btn" disabled={!undoable} onClick={() => { undoLook(); setUndoable(false); }}>Undo last change</button>
        </div>
      } />
      <SettingRow id="theme-file" title="Whole look" description="Copy or paste this browser's look, including colours. A picture is included when one is saved." below={
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            <button type="button" className="btn" onClick={() => void import("../../appearance-image.ts").then(async (m) => {
              const image = look.hasImage ? await m.backgroundDataUrl() : null;
              await navigator.clipboard?.writeText(exportLook(image));
              setNote("Copied.");
            })}>Copy appearance</button>
            <button type="button" className="btn" onClick={() => file(JSON.stringify({ "pheme-theme": 1, name: "Sample", dark: { background: "#111111", foreground: "#f5f5f5", accent: "#119a63" } }))}>Try a sample</button>
          </div>
          <textarea aria-label="Paste a theme file" rows={3} placeholder='{"pheme-appearance":2,"density":"comfortable"}' onBlur={(e) => { if (e.target.value.trim()) file(e.target.value); }} />
          {note && <p className="small" role="status">{note}</p>}
        </div>
      } />
    </>
  );
}

function ThemeStudio({ onChange }: { onChange: () => void }) {
  const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
  const mode = dark ? "dark" : "light";
  const id = dark ? "studio-dark" : "studio-light";
  const seed = (): CustomTheme => {
    const found = readLook().customThemes.find((t) => t.id === id);
    return found ?? {
      id, name: dark ? "Studio dark" : "Studio light",
      background: dark ? "#14141c" : "#f7f7f5",
      foreground: dark ? "#f4f4f5" : "#1a1a1a",
      accent: dark ? "#ffbf00" : "#119a63",
      muted: dark ? "#2a2a36" : "#ececec",
      border: dark ? "#3f3f4a" : "#d4d4d4",
      contrast: 7,
    };
  };
  const [draft, setDraft] = useState(seed);
  const apply = (next: CustomTheme) => {
    setDraft(next);
    const look = readLook();
    const rest = look.customThemes.filter((t) => t.id !== id);
    patchLook({ customThemes: [...rest, next].slice(-20), ...(mode === "dark" ? { darkTheme: id } : { lightTheme: id }) });
    onChange();
  };
  const fg = tunedForeground(draft.foreground, draft.background, draft.contrast ?? 7);
  const ratio = pairContrast(fg, draft.background);
  const verdict = ratio == null ? "Enter #rrggbb colours." : ratio >= 4.5 ? `${ratio.toFixed(1)} to 1. Passes AA for text.` : `${ratio.toFixed(1)} to 1. Below AA for text.`;
  const field = (key: "background" | "foreground" | "accent" | "muted" | "border", label: string) => (
    <label className="small grid items-center gap-2" style={{ gridTemplateColumns: "6.5rem auto 6.5rem" }}>{label}
      <input aria-label={label} type="color" value={/^#[0-9a-fA-F]{6}$/.test(draft[key] || "") ? draft[key]! : "#000000"} onChange={(e) => apply({ ...draft, [key]: e.target.value })} />
      <input aria-label={`${label} hex`} value={draft[key] || ""} onChange={(e) => { const v = e.target.value; if (/^#[0-9a-fA-F]{6}$/.test(v)) apply({ ...draft, [key]: v.toLowerCase() }); else setDraft({ ...draft, [key]: v }); }} />
    </label>
  );
  return (
    <SettingRow id="studio" title="Theme studio" description="Edits the palette tokens this app already uses, for the current light or dark mode." below={
      <div className="flex max-w-md flex-col gap-2" data-testid="theme-studio">
        {field("background", "Background")}
        {field("foreground", "Text")}
        {field("muted", "Muted")}
        {field("accent", "Accent")}
        {field("border", "Border")}
        <label className="small">Contrast target
          <input aria-label="Contrast target" type="range" min={3} max={7} step={0.5} value={draft.contrast ?? 7} onChange={(e) => apply({ ...draft, contrast: Number(e.target.value) })} />
        </label>
        <p className="small" role="status">{verdict}</p>
        <div data-testid="studio-preview" className="rounded border p-3" style={{ background: draft.background, color: fg, borderColor: draft.border }}>
          <strong style={{ color: draft.accent }}>Preview</strong>
          <p className="mt-1">The quick brown fox jumps over the lazy dog.</p>
          <code className="mt-1 inline-block rounded px-1" style={{ background: draft.muted, color: fg }}>const n = 1</code>
        </div>
        <button type="button" className="btn" onClick={() => { patchLook(mode === "dark" ? { darkTheme: "" } : { lightTheme: "" }); onChange(); }}>Use the theme's own colours</button>
      </div>
    } />
  );
}
