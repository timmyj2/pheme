/** Local appearance. One JSON blob in this browser (`pheme-appearance-v2`). Never written to the data folder. */

import { contrastRatio, ensureContrast, parseColor, toHex, type RGB } from "./themes/contrast.ts";
import { SYNTAX_IDS, syntaxColors, type SyntaxId } from "./syntax-themes.ts";

export const ACCENTS = [
  { id: "blue", label: "Blue", color: "#2563eb" },
  { id: "violet", label: "Violet", color: "#7c3aed" },
  { id: "pink", label: "Pink", color: "#db2777" },
  { id: "red", label: "Red", color: "#dc2626" },
  { id: "orange", label: "Orange", color: "#ea580c" },
  { id: "yellow", label: "Yellow", color: "#ca8a04" },
  { id: "green", label: "Green", color: "#119a63" },
  { id: "cyan", label: "Cyan", color: "#0891b2" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];
export type Density = "compact" | "comfortable" | "spacious";
export type ReadingWidth = "narrow" | "comfortable" | "wide" | "full";
export type BubbleStyle = "solid" | "soft" | "outline" | "flat";
export type MotionChoice = "auto" | "reduced" | "full";
export type BackgroundId = "none" | "gradient" | "aurora" | "lattice" | "spotlight" | "paper";

const KEY = "pheme-appearance-v2";
const UNDO_KEY = "pheme-appearance-undo";
const HEX = /^#[0-9a-fA-F]{6}$/;

export interface CustomTheme {
  id: string;
  name: string;
  background: string;
  foreground: string;
  accent: string;
  /** Optional extra stops on the same palette tokens the themes already use. */
  muted?: string;
  border?: string;
  /** Target contrast of foreground on background, from 3 to 7. Omitted keeps the authored colour. */
  contrast?: number;
}

export type UiFont = "system" | "readable" | "serif" | "mono";
export type CodeFont = "jetbrains" | "system";
export type FontScale = "80" | "90" | "100" | "110" | "125" | "150" | "175";
export type LineHeight = "tight" | "normal" | "relaxed";
export type { SyntaxId };

export const FONT_SCALES: FontScale[] = ["80", "90", "100", "110", "125", "150", "175"];
export const SYNTAX_CHOICES: { id: SyntaxId; label: string }[] = [
  { id: "app", label: "Match the theme" },
  { id: "plain", label: "Plain" },
  { id: "ink", label: "Ink" },
  { id: "forest", label: "Forest" },
  { id: "solar", label: "Solar" },
  { id: "contrast", label: "High contrast" },
];

export interface Look {
  accent: AccentId | "" | "neutral" | "custom";
  customAccent: string;
  density: Density;
  radius: number;
  width: ReadingWidth;
  bubbles: BubbleStyle;
  motion: MotionChoice;
  reduceTransparency: boolean;
  contrast: "normal" | "increased";
  background: BackgroundId;
  blur: number;
  uiFont: UiFont;
  chatFont: UiFont;
  codeFont: CodeFont;
  fontScale: FontScale;
  lineHeight: LineHeight;
  codeTheme: SyntaxId;
  imageOpacity: number;
  panelAlpha: number;
  hasImage: boolean;
  /** Cards keep diffs and shell results. Log is one row per tool call. */
  transcript: "cards" | "log";
  lightTheme: string;
  darkTheme: string;
  customThemes: CustomTheme[];
}

export const DEFAULT_LOOK: Look = {
  accent: "", customAccent: "#119a63", density: "comfortable", radius: 8, width: "comfortable",
  bubbles: "solid", motion: "auto", reduceTransparency: false, contrast: "normal", background: "none",
  blur: 0, uiFont: "system", chatFont: "system", codeFont: "jetbrains", fontScale: "110", lineHeight: "normal",
  codeTheme: "app", imageOpacity: 40, panelAlpha: 100, hasImage: false, transcript: "cards", lightTheme: "", darkTheme: "", customThemes: [],
};

export interface ThemeFile {
  "pheme-theme": 1;
  name: string;
  light?: { background: string; foreground: string; accent: string };
  dark?: { background: string; foreground: string; accent: string };
}

function hexOf(v: unknown): string | null {
  return typeof v === "string" && HEX.test(v) ? v.toLowerCase() : null;
}

/** Rejects bad colours, unknown keys and oversized files. Never evaluates the text. */
export function parseThemeImport(raw: string): { ok: true; file: ThemeFile } | { ok: false; error: string } {
  if (raw.length > 8_000) return { ok: false, error: "That file is too large." };
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { ok: false, error: "That is not JSON." }; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "That is not a theme file." };
  const o = data as Record<string, unknown>;
  for (const k of Object.keys(o)) {
    if (!["pheme-theme", "name", "light", "dark"].includes(k)) return { ok: false, error: `Unknown field ${k}.` };
  }
  if (o["pheme-theme"] !== 1) return { ok: false, error: "Unrecognised theme file." };
  if (typeof o.name !== "string" || !o.name.trim() || o.name.length > 40) return { ok: false, error: "Give the theme a short name." };
  const side = (v: unknown, label: string): { background: string; foreground: string; accent: string } | string | null => {
    if (v === undefined) return null;
    if (!v || typeof v !== "object" || Array.isArray(v)) return `The ${label} colours are missing.`;
    const s = v as Record<string, unknown>;
    for (const k of Object.keys(s)) if (!["background", "foreground", "accent"].includes(k)) return `Unknown ${label} colour ${k}.`;
    const background = hexOf(s.background), foreground = hexOf(s.foreground), accent = hexOf(s.accent);
    if (!background || !foreground || !accent) return `Each ${label} colour must look like #112233.`;
    return { background, foreground, accent };
  };
  const light = side(o.light, "light");
  if (typeof light === "string") return { ok: false, error: light };
  const dark = side(o.dark, "dark");
  if (typeof dark === "string") return { ok: false, error: dark };
  if (!light && !dark) return { ok: false, error: "A theme needs light or dark colours." };
  return { ok: true, file: { "pheme-theme": 1, name: o.name.trim(), ...(light ? { light } : {}), ...(dark ? { dark } : {}) } };
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, Math.round(n)));
}

function oneOf<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(v as T) ? (v as T) : fallback;
}

function themeOf(t: unknown): CustomTheme | null {
  if (!t || typeof t !== "object") return null;
  const o = t as CustomTheme;
  const background = hexOf(o.background), foreground = hexOf(o.foreground), accent = hexOf(o.accent);
  if (!background || !foreground || !accent || typeof o.name !== "string" || typeof o.id !== "string") return null;
  const theme: CustomTheme = { id: o.id.slice(0, 40), name: o.name.slice(0, 40), background, foreground, accent };
  const muted = hexOf(o.muted), border = hexOf(o.border);
  if (muted) theme.muted = muted;
  if (border) theme.border = border;
  if (typeof o.contrast === "number" && Number.isFinite(o.contrast)) theme.contrast = Math.min(7, Math.max(3, Math.round(o.contrast * 2) / 2));
  return theme;
}

function legacyScale(): FontScale {
  try {
    const raw = localStorage.getItem("pheme-text-scale");
    if (raw && FONT_SCALES.includes(raw as FontScale)) return raw as FontScale;
  } catch { /* private mode */ }
  return "110";
}

function migrate(): Look {
  const look = { ...DEFAULT_LOOK, customThemes: [] as CustomTheme[] };
  try {
    const accent = localStorage.getItem("pheme-accent") ?? "";
    if (ACCENTS.some((a) => a.id === accent)) look.accent = accent as AccentId;
    const density = localStorage.getItem("pheme-density");
    if (density === "compact" || density === "comfortable" || density === "spacious") look.density = density;
  } catch { /* private mode */ }
  return look;
}

function sanitizeLook(o: Partial<Look>): Look {
  const accent = o.accent === "neutral" || o.accent === "custom" || o.accent === "" || ACCENTS.some((a) => a.id === o.accent) ? o.accent! : "";
    const fonts: UiFont[] = ["system", "readable", "serif", "mono"];
    return {
      ...DEFAULT_LOOK,
      accent,
      customAccent: hexOf(o.customAccent) ?? DEFAULT_LOOK.customAccent,
      density: o.density === "compact" || o.density === "spacious" ? o.density : "comfortable",
      radius: clamp(Number(o.radius ?? DEFAULT_LOOK.radius), 0, 20),
      width: oneOf(o.width, ["narrow", "comfortable", "wide", "full"] as const, "comfortable"),
      bubbles: oneOf(o.bubbles, ["solid", "soft", "outline", "flat"] as const, "solid"),
      motion: oneOf(o.motion, ["auto", "reduced", "full"] as const, "auto"),
      reduceTransparency: o.reduceTransparency === true,
      contrast: o.contrast === "increased" ? "increased" : "normal",
      background: oneOf(o.background, ["none", "gradient", "aurora", "lattice", "spotlight", "paper"] as const, "none"),
      blur: clamp(Number(o.blur ?? 0), 0, 40),
      uiFont: oneOf(o.uiFont, fonts, "system"),
      chatFont: oneOf(o.chatFont, fonts, "system"),
      codeFont: o.codeFont === "system" ? "system" : "jetbrains",
      fontScale: FONT_SCALES.includes(o.fontScale as FontScale) ? (o.fontScale as FontScale) : legacyScale(),
      lineHeight: oneOf(o.lineHeight, ["tight", "normal", "relaxed"] as const, "normal"),
      codeTheme: oneOf(o.codeTheme, SYNTAX_IDS, "app"),
      imageOpacity: clamp(Number(o.imageOpacity ?? DEFAULT_LOOK.imageOpacity), 0, 80),
      panelAlpha: clamp(Number(o.panelAlpha ?? 100), 40, 100),
      hasImage: o.hasImage === true,
      transcript: o.transcript === "log" ? "log" : "cards",
      lightTheme: typeof o.lightTheme === "string" ? o.lightTheme.slice(0, 40) : "",
      darkTheme: typeof o.darkTheme === "string" ? o.darkTheme.slice(0, 40) : "",
      customThemes: Array.isArray(o.customThemes) ? o.customThemes.map(themeOf).filter((t): t is CustomTheme => !!t).slice(0, 20) : [],
    };
}

export function readLook(): Look {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return migrate();
    return sanitizeLook(JSON.parse(raw) as Partial<Look>);
  } catch {
    return migrate();
  }
}

export function writeLook(look: Look): void {
  const clean = sanitizeLook(look);
  try {
    localStorage.setItem(KEY, JSON.stringify(clean));
    localStorage.setItem("pheme-text-scale", clean.fontScale);
  } catch { /* private mode */ }
  applyAppearance();
  try { window.dispatchEvent(new Event("pheme-look")); } catch { /* no window */ }
}

let lastUndoAt = 0;

export function patchLook(patch: Partial<Look>): Look {
  const prev = readLook();
  const now = Date.now();
  if (now - lastUndoAt > 500) {
    try { localStorage.setItem(UNDO_KEY, JSON.stringify(prev)); } catch { /* private mode */ }
  }
  lastUndoAt = now;
  writeLook({ ...prev, ...patch });
  return readLook();
}

export function canUndoLook(): boolean {
  try { return !!localStorage.getItem(UNDO_KEY); } catch { return false; }
}

/** Restores the look from before the last change. One step only. */
export function undoLook(): Look | null {
  let raw: string | null = null;
  try { raw = localStorage.getItem(UNDO_KEY); } catch { return null; }
  if (!raw) return null;
  try { localStorage.removeItem(UNDO_KEY); } catch { /* private mode */ }
  try { writeLook({ ...DEFAULT_LOOK, ...(JSON.parse(raw) as Partial<Look>) }); } catch { return null; }
  return readLook();
}

export function readAccent(): AccentId | "" {
  const a = readLook().accent;
  return ACCENTS.some((x) => x.id === a) ? (a as AccentId) : "";
}
export function readDensity(): Density {
  const d = readLook().density;
  return d === "compact" || d === "spacious" ? d : "comfortable";
}

function accentColor(look: Look, dark: boolean): string | null {
  if (look.accent === "") return null;
  if (look.accent === "neutral") return dark ? "#f5f5f5" : "#171717";
  if (look.accent === "custom") return hexOf(look.customAccent);
  return ACCENTS.find((a) => a.id === look.accent)?.color ?? null;
}

const WIDTHS: Record<ReadingWidth, string> = { narrow: "720px", comfortable: "860px", wide: "1100px", full: "100%" };
const FONTS: Record<UiFont, string> = {
  system: '"Segoe UI Variable", "Segoe UI", system-ui, sans-serif',
  readable: 'Verdana, "Segoe UI", sans-serif',
  serif: 'Georgia, "Iowan Old Style", "Palatino Linotype", Palatino, serif',
  mono: '"JetBrains Mono", "Cascadia Mono", "Cascadia Code", ui-monospace, monospace',
};
const CODE_FONTS: Record<CodeFont, string> = {
  jetbrains: '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace',
  system: 'ui-monospace, "Cascadia Mono", "Segoe UI Mono", monospace',
};
const LINE: Record<LineHeight, string> = { tight: "1.35", normal: "1.55", relaxed: "1.75" };
const SYNTAX_VARS: Record<keyof import("./syntax-themes.ts").SyntaxColors, string> = {
  keyword: "--md-hl-keyword", string: "--md-hl-string", comment: "--md-hl-comment", number: "--md-hl-number",
  title: "--md-hl-title", builtin: "--md-hl-builtin", name: "--md-hl-name", meta: "--md-hl-meta",
  added: "--md-hl-added", deleted: "--md-hl-deleted", addedBg: "--md-hl-added-bg", deletedBg: "--md-hl-deleted-bg",
  fg: "--md-code-fg", bg: "--md-code-bg",
};

let paintedImage: string | null = null;

/** Called when a local background picture is ready or cleared. */
export function setPaintedImage(url: string | null): void {
  paintedImage = url;
  applyAppearance();
}

function mixRgb(a: RGB, b: RGB, t: number): RGB {
  const m = (x: number, y: number) => Math.round(x + (y - x) * t);
  return { r: m(a.r, b.r), g: m(a.g, b.g), b: m(a.b, b.b) };
}

/** Moves the text colour toward or away from the background until its contrast is about `target`. */
export function tunedForeground(foreground: string, background: string, target: number): string {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg) return foreground;
  if (contrastRatio(fg, bg) <= target + 0.05) return toHex(ensureContrast(fg, bg, target));
  let lo = 0;
  let hi = 1;
  let best = fg;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) / 2;
    const mixed = mixRgb(fg, bg, mid);
    if (contrastRatio(mixed, bg) >= target) { best = mixed; lo = mid; } else hi = mid;
  }
  return toHex(best);
}

export function pairContrast(foreground: string, background: string): number | null {
  const fg = parseColor(foreground);
  const bg = parseColor(background);
  if (!fg || !bg) return null;
  return contrastRatio(fg, bg);
}

/** Paint the look onto the document. Call this after the theme, which also writes --dt-primary. */
export function applyAppearance(): void {
  const look = readLook();
  const root = document.documentElement;
  const dark = root.classList.contains("dark");
  root.dataset.density = look.density;
  root.dataset.motion = look.motion;
  root.dataset.bubbles = look.bubbles;
  root.dataset.background = look.background;
  root.dataset.contrast = look.contrast;
  root.dataset.codeTheme = look.codeTheme;
  root.dataset.transcript = look.transcript;
  if (look.reduceTransparency) root.dataset.transparency = "reduced";
  else delete root.dataset.transparency;
  root.style.setProperty("--radius", `${look.radius}px`);
  root.style.setProperty("--chat-max-width", WIDTHS[look.width] ?? WIDTHS.comfortable);
  root.style.setProperty("--ui-font", FONTS[look.uiFont] ?? FONTS.system);
  root.style.setProperty("--chat-font", FONTS[look.chatFont] ?? FONTS.system);
  root.style.setProperty("--code-font", CODE_FONTS[look.codeFont] ?? CODE_FONTS.jetbrains);
  root.style.setProperty("--dt-font-mono", CODE_FONTS[look.codeFont] ?? CODE_FONTS.jetbrains);
  root.style.setProperty("--chat-text-scale", String(Number(look.fontScale) / 100));
  root.style.setProperty("--dt-line-height", LINE[look.lineHeight] ?? LINE.normal);
  root.style.setProperty("--bg-blur", `${look.blur}px`);
  root.style.setProperty("--dt-image-opacity", String(look.imageOpacity));
  root.style.setProperty("--dt-image-blur", `${look.blur}px`);
  root.style.setProperty("--dt-panel-alpha", String(look.reduceTransparency ? 100 : look.panelAlpha));
  if (look.hasImage && paintedImage) {
    root.dataset.bgImage = "1";
    root.style.setProperty("--dt-bg-image", `url("${paintedImage}")`);
  } else {
    delete root.dataset.bgImage;
    root.style.removeProperty("--dt-bg-image");
  }
  if (!look.reduceTransparency && look.panelAlpha < 100) root.dataset.panelClear = "1";
  else delete root.dataset.panelClear;
  const syntax = syntaxColors(look.codeTheme, dark);
  for (const [key, cssVar] of Object.entries(SYNTAX_VARS)) {
    const value = syntax?.[key as keyof typeof syntax];
    if (value) root.style.setProperty(cssVar, value);
    else root.style.removeProperty(cssVar);
  }
  const color = accentColor(look, dark);
  if (!color) delete root.dataset.accent;
  else {
    root.dataset.accent = look.accent;
    root.style.setProperty("--dt-primary", color);
    root.style.setProperty("--dt-ring", color);
    root.style.setProperty("--theme-primary", color);
  }
  const custom = look.customThemes.find((t) => t.id === (dark ? look.darkTheme : look.lightTheme));
  if (custom) {
    const fg = custom.contrast ? tunedForeground(custom.foreground, custom.background, custom.contrast) : custom.foreground;
    root.style.setProperty("--dt-background", custom.background);
    root.style.setProperty("--dt-card", custom.background);
    root.style.setProperty("--dt-popover", custom.background);
    root.style.setProperty("--dt-sidebar", custom.background);
    root.style.setProperty("--dt-foreground", fg);
    root.style.setProperty("--dt-card-foreground", fg);
    root.style.setProperty("--dt-sidebar-foreground", fg);
    root.style.setProperty("--dt-primary", custom.accent);
    root.style.setProperty("--dt-ring", custom.accent);
    root.style.setProperty("--theme-primary", custom.accent);
    if (custom.muted) root.style.setProperty("--dt-muted", custom.muted);
    if (custom.border) root.style.setProperty("--dt-border", custom.border);
  }
}

export function saveAccent(id: AccentId | ""): void {
  patchLook({ accent: id });
}
export function saveDensity(density: Density): void {
  patchLook({ density });
}

export function exportLook(imageData?: string | null): string {
  return JSON.stringify({ "pheme-appearance": 2, ...readLook(), ...(imageData ? { imageData } : {}) }, null, 2);
}

export function importLook(raw: string): { ok: true } | { ok: false; error: string } {
  if (raw.length > 2_200_000) return { ok: false, error: "That file is too large." };
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { ok: false, error: "That is not JSON." }; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "That is not an appearance file." };
  const o = data as Record<string, unknown>;
  if (o["pheme-appearance"] !== 2 && o["pheme-theme"] !== 1) return { ok: false, error: "Unrecognised appearance file." };
  if (o["pheme-theme"] === 1) {
    if (raw.length > 8_000) return { ok: false, error: "That file is too large." };
    const parsed = parseThemeImport(raw);
    if (!parsed.ok) return parsed;
    const side = parsed.file.dark ?? parsed.file.light!;
    const theme: CustomTheme = { id: `c-${Date.now()}`, name: parsed.file.name, background: side.background, foreground: side.foreground, accent: side.accent };
    const look = readLook();
    patchLook({ customThemes: [...look.customThemes, theme].slice(-20), darkTheme: theme.id, lightTheme: theme.id });
    return { ok: true };
  }
  const imageData = o.imageData;
  if (imageData !== undefined && (typeof imageData !== "string" || !imageData.startsWith("data:image/") || imageData.length > 2_000_000)) {
    return { ok: false, error: "The background picture is not a PNG, JPEG or WebP." };
  }
  const { ["pheme-appearance"]: _v, imageData: _img, ...rest } = o;
  patchLook(rest as Partial<Look>);
  if (typeof imageData === "string") {
    void import("./appearance-image.ts").then((m) => m.saveBackgroundDataUrl(imageData));
  }
  return { ok: true };
}
