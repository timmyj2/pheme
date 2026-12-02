/** Local appearance choices. They never touch the data folder. An empty accent leaves the theme's own colour. */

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
export type Density = "comfortable" | "compact";

const ACCENT_KEY = "pheme-accent";
const DENSITY_KEY = "pheme-density";

export function readAccent(): AccentId | "" {
  try {
    const v = localStorage.getItem(ACCENT_KEY) ?? "";
    return ACCENTS.some((a) => a.id === v) ? (v as AccentId) : "";
  } catch {
    return "";
  }
}

export function readDensity(): Density {
  try {
    return localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable";
  } catch {
    return "comfortable";
  }
}

/** Paint the accent and density onto the document. Call this after the theme, which also writes --dt-primary. */
export function applyAppearance(accent = readAccent(), density = readDensity()): void {
  const root = document.documentElement;
  root.dataset.density = density;
  if (!accent) {
    delete root.dataset.accent;
    return;
  }
  const found = ACCENTS.find((a) => a.id === accent);
  if (!found) return;
  root.dataset.accent = found.id;
  root.style.setProperty("--dt-primary", found.color);
  root.style.setProperty("--dt-ring", found.color);
  root.style.setProperty("--theme-primary", found.color);
}

export function saveAccent(id: AccentId | ""): void {
  try {
    if (id) localStorage.setItem(ACCENT_KEY, id);
    else localStorage.removeItem(ACCENT_KEY);
  } catch { /* private mode */ }
  applyAppearance(id, readDensity());
}

export function saveDensity(density: Density): void {
  try { localStorage.setItem(DENSITY_KEY, density); } catch { /* private mode */ }
  applyAppearance(readAccent(), density);
}
