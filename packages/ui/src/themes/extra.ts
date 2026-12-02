// Hand-written palettes. They use the same shape as the generated themes and are checked by contrast.test.ts.
import type { Palette, Theme } from "./presets.ts";

function fill(o: {
  background: string; foreground: string; primary: string; primaryForeground: string;
  muted: string; mutedForeground: string; sidebar: string; card: string; bubble: string; border: string;
  destructive?: string;
}): Palette {
  const destructive = o.destructive ?? "#b42318";
  return {
    background: o.background, foreground: o.foreground, card: o.card, cardForeground: o.foreground,
    muted: o.muted, mutedForeground: o.mutedForeground, popover: o.card, primary: o.primary,
    primaryForeground: o.primaryForeground, secondary: o.muted, accent: o.bubble, border: o.border,
    input: o.background, ring: o.primary, destructive, destructiveForeground: "#ffffff",
    sidebar: o.sidebar, sidebarBorder: o.border, userBubble: o.bubble, userBubbleBorder: o.border,
    popoverForeground: o.foreground, secondaryForeground: o.foreground, accentForeground: o.foreground,
    midground: o.primary, composerRing: o.primary,
  };
}

/** Original palettes. Two of them are high contrast. */
export const EXTRA_THEMES: Theme[] = [
  {
    name: "paper", label: "Paper", blurb: "Warm paper and ink",
    light: fill({ background: "#faf7f2", foreground: "#1c1917", primary: "#9a3412", primaryForeground: "#ffffff", muted: "#f3efe8", mutedForeground: "#44403c", sidebar: "#f3efe8", card: "#fffdf8", bubble: "#efe6d6", border: "#d6d3d1" }),
    dark: fill({ background: "#1c1917", foreground: "#faf7f2", primary: "#fdba74", primaryForeground: "#1c1917", muted: "#292524", mutedForeground: "#d6d3d1", sidebar: "#231f1d", card: "#292524", bubble: "#44403c", border: "#57534e", destructive: "#f87171" }),
  },
  {
    name: "graphite", label: "Graphite", blurb: "Neutral grey, no colour",
    light: fill({ background: "#f4f4f5", foreground: "#18181b", primary: "#18181b", primaryForeground: "#ffffff", muted: "#e4e4e7", mutedForeground: "#3f3f46", sidebar: "#ececee", card: "#ffffff", bubble: "#e4e4e7", border: "#d4d4d8" }),
    dark: fill({ background: "#09090b", foreground: "#fafafa", primary: "#fafafa", primaryForeground: "#09090b", muted: "#18181b", mutedForeground: "#d4d4d8", sidebar: "#111113", card: "#18181b", bubble: "#27272a", border: "#3f3f46", destructive: "#f87171" }),
  },
  {
    name: "dusk", label: "Dusk", blurb: "Indigo evening",
    light: fill({ background: "#f5f3ff", foreground: "#1e1b4b", primary: "#4338ca", primaryForeground: "#ffffff", muted: "#ede9fe", mutedForeground: "#3730a3", sidebar: "#ede9fe", card: "#ffffff", bubble: "#ddd6fe", border: "#c4b5fd" }),
    dark: fill({ background: "#0f1024", foreground: "#eef2ff", primary: "#a5b4fc", primaryForeground: "#0f1024", muted: "#1e1b4b", mutedForeground: "#c7d2fe", sidebar: "#151633", card: "#1e1b4b", bubble: "#312e81", border: "#4338ca", destructive: "#fca5a5" }),
  },
  {
    name: "aurora", label: "Aurora", blurb: "Green night sky",
    light: fill({ background: "#f0fdf4", foreground: "#052e16", primary: "#047857", primaryForeground: "#ffffff", muted: "#dcfce7", mutedForeground: "#14532d", sidebar: "#dcfce7", card: "#ffffff", bubble: "#bbf7d0", border: "#86efac" }),
    dark: fill({ background: "#022c22", foreground: "#ecfdf5", primary: "#34d399", primaryForeground: "#022c22", muted: "#064e3b", mutedForeground: "#a7f3d0", sidebar: "#03352a", card: "#064e3b", bubble: "#065f46", border: "#047857", destructive: "#fca5a5" }),
  },
  {
    name: "harbor", label: "Harbor", blurb: "Deep blue water",
    light: fill({ background: "#f0f9ff", foreground: "#0c4a6e", primary: "#0369a1", primaryForeground: "#ffffff", muted: "#e0f2fe", mutedForeground: "#075985", sidebar: "#e0f2fe", card: "#ffffff", bubble: "#bae6fd", border: "#7dd3fc" }),
    dark: fill({ background: "#082f49", foreground: "#f0f9ff", primary: "#7dd3fc", primaryForeground: "#082f49", muted: "#0c4a6e", mutedForeground: "#bae6fd", sidebar: "#0a3a56", card: "#0c4a6e", bubble: "#075985", border: "#0369a1", destructive: "#fca5a5" }),
  },
  {
    name: "rosewood", label: "Rosewood", blurb: "Warm rose on cream",
    light: fill({ background: "#fff1f2", foreground: "#4c0519", primary: "#be123c", primaryForeground: "#ffffff", muted: "#ffe4e6", mutedForeground: "#9f1239", sidebar: "#ffe4e6", card: "#ffffff", bubble: "#fecdd3", border: "#fda4af" }),
    dark: fill({ background: "#1f0a12", foreground: "#fff1f2", primary: "#fb7185", primaryForeground: "#1f0a12", muted: "#3f1220", mutedForeground: "#fecdd3", sidebar: "#2a0e18", card: "#3f1220", bubble: "#881337", border: "#9f1239", destructive: "#fecaca" }),
  },
  {
    name: "sand", label: "Sand", blurb: "Pale desert daylight",
    light: fill({ background: "#faf6ef", foreground: "#292524", primary: "#a16207", primaryForeground: "#ffffff", muted: "#f5f0e6", mutedForeground: "#44403c", sidebar: "#f5f0e6", card: "#fffdf8", bubble: "#e7e0d2", border: "#d6d3d1" }),
    dark: fill({ background: "#1c1917", foreground: "#faf6ef", primary: "#facc15", primaryForeground: "#1c1917", muted: "#292524", mutedForeground: "#e7e5e4", sidebar: "#231f1d", card: "#292524", bubble: "#44403c", border: "#57534e", destructive: "#f87171" }),
  },
  {
    name: "contrast-light", label: "High contrast light", blurb: "Black on white, AAA body text",
    light: fill({ background: "#ffffff", foreground: "#000000", primary: "#0000ee", primaryForeground: "#ffffff", muted: "#f2f2f2", mutedForeground: "#1a1a1a", sidebar: "#f2f2f2", card: "#ffffff", bubble: "#e6e6e6", border: "#000000" }),
  },
  {
    name: "contrast-dark", label: "High contrast dark", blurb: "White on black, AAA body text",
    dark: fill({ background: "#000000", foreground: "#ffffff", primary: "#ffff00", primaryForeground: "#000000", muted: "#1a1a1a", mutedForeground: "#ffffff", sidebar: "#0a0a0a", card: "#111111", bubble: "#222222", border: "#ffffff", destructive: "#ff6b6b" }),
  },
];
