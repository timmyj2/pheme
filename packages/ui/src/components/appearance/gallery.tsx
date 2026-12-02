// Adapted from beUI (MIT, Copyright (c) 2026 Saurabh Chauhan), animated color selector (swatches and a live preview, rewritten without motion).
import { useMemo, useState } from "react";
import { THEMES, themeValue, type Mode, type Theme } from "../../themes/presets.ts";
import { TID } from "../../testids.ts";

function swatch(theme: Theme, mode: Mode) {
  const side = mode === "light" ? theme.light ?? theme.dark : theme.dark ?? theme.light;
  return side!;
}

/** A card per theme, drawn from that theme's own colours. */
export function ThemeGallery({ mode, value, onPick }: { mode: Mode; value: string; onPick: (theme: string) => void }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const n = q.trim().toLowerCase();
    return THEMES.filter((t) => !n || t.label.toLowerCase().includes(n) || t.name.includes(n) || (t.blurb ?? "").toLowerCase().includes(n));
  }, [q]);
  return (
    <div className="theme-gallery" data-testid={TID.themeGallery}>
      <input aria-label="Search themes" placeholder="Search themes" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="theme-grid" role="listbox" aria-label="Themes">
        {shown.map((t) => {
          const p = swatch(t, mode === "system" ? "dark" : mode);
          const on = value === t.name;
          const one = !t.light || !t.dark;
          return (
            <button key={t.name} type="button" role="option" aria-selected={on} className={on ? "is-on" : ""} onClick={() => onPick(themeValue(t.name, mode === "system" ? "system" : mode))}>
              <span className="theme-mini" style={{ background: p.background, color: p.foreground, borderColor: p.border }}>
                <i style={{ background: p.sidebar }} />
                <span>
                  <b style={{ background: p.foreground }} />
                  <b style={{ background: p.mutedForeground, width: "60%" }} />
                  <em style={{ background: p.primary, color: p.primaryForeground }} />
                </span>
              </span>
              <strong>{t.label}</strong>
              <small>{one ? "One mode" : (t.blurb ?? "Light and dark")}</small>
            </button>
          );
        })}
      </div>
      {shown.length === 0 && <p className="muted small">No themes match.</p>}
    </div>
  );
}
