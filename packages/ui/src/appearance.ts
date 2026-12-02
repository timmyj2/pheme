/** Local appearance. One JSON blob in this browser (`pheme-appearance-v2`). Never written to the data folder. */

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
const HEX = /^#[0-9a-fA-F]{6}$/;

export interface CustomTheme {
  id: string;
  name: string;
  background: string;
  foreground: string;
  accent: string;
}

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
  uiFont: "system" | "readable" | "serif";
  codeTheme: "app" | "plain";
  lightTheme: string;
  darkTheme: string;
  customThemes: CustomTheme[];
}

export const DEFAULT_LOOK: Look = {
  accent: "", customAccent: "#119a63", density: "comfortable", radius: 8, width: "comfortable",
  bubbles: "solid", motion: "auto", reduceTransparency: false, contrast: "normal", background: "none",
  blur: 0, uiFont: "system", codeTheme: "app", lightTheme: "", darkTheme: "", customThemes: [],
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

export function readLook(): Look {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return migrate();
    const o = JSON.parse(raw) as Partial<Look>;
    const accent = o.accent === "neutral" || o.accent === "custom" || o.accent === "" || ACCENTS.some((a) => a.id === o.accent) ? o.accent! : "";
    return {
      ...DEFAULT_LOOK,
      ...o,
      accent,
      customAccent: hexOf(o.customAccent) ?? DEFAULT_LOOK.customAccent,
      density: o.density === "compact" || o.density === "spacious" ? o.density : "comfortable",
      radius: clamp(Number(o.radius ?? DEFAULT_LOOK.radius), 0, 20),
      blur: clamp(Number(o.blur ?? 0), 0, 40),
      customThemes: Array.isArray(o.customThemes) ? o.customThemes.filter((t) => t && hexOf(t.background) && hexOf(t.foreground) && hexOf(t.accent) && typeof t.name === "string").slice(0, 20) : [],
    };
  } catch {
    return migrate();
  }
}

export function writeLook(look: Look): void {
  try { localStorage.setItem(KEY, JSON.stringify(look)); } catch { /* private mode */ }
  applyAppearance();
}

export function patchLook(patch: Partial<Look>): Look {
  const next = { ...readLook(), ...patch };
  writeLook(next);
  return next;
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
const FONTS = {
  system: "var(--dt-font-sans)",
  readable: "Verdana, \"Segoe UI\", sans-serif",
  serif: "Georgia, \"Iowan Old Style\", \"Palatino Linotype\", serif",
};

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
  if (look.reduceTransparency) root.dataset.transparency = "reduced";
  else delete root.dataset.transparency;
  root.style.setProperty("--radius", `${look.radius}px`);
  root.style.setProperty("--chat-max-width", WIDTHS[look.width] ?? WIDTHS.comfortable);
  root.style.setProperty("--ui-font", FONTS[look.uiFont] ?? FONTS.system);
  root.style.setProperty("--bg-blur", `${look.blur}px`);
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
    root.style.setProperty("--dt-background", custom.background);
    root.style.setProperty("--dt-foreground", custom.foreground);
    root.style.setProperty("--dt-primary", custom.accent);
    root.style.setProperty("--theme-primary", custom.accent);
  }
}

export function saveAccent(id: AccentId | ""): void {
  patchLook({ accent: id });
}
export function saveDensity(density: Density): void {
  patchLook({ density });
}

export function exportLook(): string {
  return JSON.stringify({ "pheme-appearance": 2, ...readLook() }, null, 2);
}

export function importLook(raw: string): { ok: true } | { ok: false; error: string } {
  if (raw.length > 40_000) return { ok: false, error: "That file is too large." };
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return { ok: false, error: "That is not JSON." }; }
  if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, error: "That is not an appearance file." };
  const o = data as Record<string, unknown>;
  if (o["pheme-appearance"] !== 2 && o["pheme-theme"] !== 1) return { ok: false, error: "Unrecognised appearance file." };
  if (o["pheme-theme"] === 1) {
    const parsed = parseThemeImport(raw);
    if (!parsed.ok) return parsed;
    const side = parsed.file.dark ?? parsed.file.light!;
    const theme: CustomTheme = { id: `c-${Date.now()}`, name: parsed.file.name, background: side.background, foreground: side.foreground, accent: side.accent };
    const look = readLook();
    patchLook({ customThemes: [...look.customThemes, theme].slice(-20), darkTheme: theme.id, lightTheme: theme.id });
    return { ok: true };
  }
  const { ["pheme-appearance"]: _v, ...rest } = o;
  patchLook(rest as Partial<Look>);
  return { ok: true };
}
