/** Hand-written code colours. No highlighter library: these only recolour the token classes Pheme already emits. */

export const SYNTAX_IDS = ["app", "plain", "ink", "forest", "solar", "contrast"] as const;
export type SyntaxId = (typeof SYNTAX_IDS)[number];

export interface SyntaxColors {
  keyword: string;
  string: string;
  comment: string;
  number: string;
  title: string;
  builtin: string;
  name: string;
  meta: string;
  added: string;
  deleted: string;
  addedBg: string;
  deletedBg: string;
  fg: string;
  bg: string;
}

const PLAIN: SyntaxColors = {
  keyword: "inherit", string: "inherit", comment: "inherit", number: "inherit", title: "inherit",
  builtin: "inherit", name: "inherit", meta: "inherit", added: "inherit", deleted: "inherit",
  addedBg: "transparent", deletedBg: "transparent", fg: "inherit", bg: "transparent",
};

const LIGHT: Record<Exclude<SyntaxId, "app" | "plain">, SyntaxColors> = {
  ink: {
    keyword: "#8250df", string: "#0a3069", comment: "#6e7781", number: "#953800", title: "#8250df",
    builtin: "#0550ae", name: "#116329", meta: "#6e7781", added: "#116329", deleted: "#cf222e",
    addedBg: "#dafbe1", deletedBg: "#ffebe9", fg: "#1f2328", bg: "#f6f8fa",
  },
  forest: {
    keyword: "#1f6b4a", string: "#0f5132", comment: "#5c6b62", number: "#8a5a00", title: "#146c43",
    builtin: "#3d6b4f", name: "#0f6b3a", meta: "#6b5b3a", added: "#146c43", deleted: "#a4262c",
    addedBg: "#e6f4ea", deletedBg: "#fde7e9", fg: "#1b2420", bg: "#f3f7f4",
  },
  solar: {
    keyword: "#859900", string: "#2aa198", comment: "#93a1a1", number: "#d33682", title: "#b58900",
    builtin: "#cb4b16", name: "#268bd2", meta: "#6c71c4", added: "#859900", deleted: "#dc322f",
    addedBg: "#eee8d5", deletedBg: "#fdf2e3", fg: "#657b83", bg: "#fdf6e3",
  },
  contrast: {
    keyword: "#000000", string: "#000000", comment: "#1a1a1a", number: "#000000", title: "#000000",
    builtin: "#000000", name: "#000000", meta: "#000000", added: "#003300", deleted: "#660000",
    addedBg: "#ccffcc", deletedBg: "#ffcccc", fg: "#000000", bg: "#ffffff",
  },
};

const DARK: Record<Exclude<SyntaxId, "app" | "plain">, SyntaxColors> = {
  ink: {
    keyword: "#d2a8ff", string: "#a5d6ff", comment: "#8b949e", number: "#ffa657", title: "#d2a8ff",
    builtin: "#79c0ff", name: "#7ee787", meta: "#8b949e", added: "#7ee787", deleted: "#ff7b72",
    addedBg: "#1b4721", deletedBg: "#78191b", fg: "#e6edf3", bg: "#0d1117",
  },
  forest: {
    keyword: "#7dcea0", string: "#a8e6cf", comment: "#8aa399", number: "#e6c07b", title: "#8fd9b3",
    builtin: "#6fbf9b", name: "#5dcaa5", meta: "#c4b48a", added: "#8fd9b3", deleted: "#f0a8a4",
    addedBg: "#143528", deletedBg: "#4a1c1c", fg: "#e7f2ec", bg: "#121a16",
  },
  solar: {
    keyword: "#859900", string: "#2aa198", comment: "#586e75", number: "#d33682", title: "#b58900",
    builtin: "#cb4b16", name: "#268bd2", meta: "#6c71c4", added: "#859900", deleted: "#dc322f",
    addedBg: "#073642", deletedBg: "#3d1f1f", fg: "#839496", bg: "#002b36",
  },
  contrast: {
    keyword: "#ffffff", string: "#ffffff", comment: "#e6e6e6", number: "#ffffff", title: "#ffffff",
    builtin: "#ffffff", name: "#ffffff", meta: "#ffffff", added: "#b6ffb6", deleted: "#ffb3b3",
    addedBg: "#003300", deletedBg: "#660000", fg: "#ffffff", bg: "#000000",
  },
};

/** `app` returns null so the theme stylesheet keeps its own colours. */
export function syntaxColors(id: SyntaxId, dark: boolean): SyntaxColors | null {
  if (id === "app") return null;
  if (id === "plain") return PLAIN;
  return (dark ? DARK : LIGHT)[id];
}
