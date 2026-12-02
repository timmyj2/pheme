import { describe, expect, it, vi } from "vitest";
import { exportLook, importLook, pairContrast, patchLook, readLook, tunedForeground, undoLook } from "../src/appearance.ts";
import { syntaxColors } from "../src/syntax-themes.ts";

describe("appearance studio", () => {
  it("undoes the last look change and keeps a dragged slider as one step", () => {
    vi.useFakeTimers();
    vi.setSystemTime(10_000);
    patchLook({ radius: 3 });
    vi.setSystemTime(11_000);
    patchLook({ radius: 9 });
    expect(readLook().radius).toBe(9);
    undoLook();
    expect(readLook().radius).toBe(3);
    vi.useRealTimers();
  });

  it("round-trips the whole look and rejects a bad picture", () => {
    patchLook({ chatFont: "serif", codeTheme: "forest", lineHeight: "relaxed", fontScale: "125", contrast: "increased" });
    const raw = exportLook();
    patchLook({ chatFont: "system", codeTheme: "app" });
    expect(importLook(raw).ok).toBe(true);
    expect(readLook()).toMatchObject({ chatFont: "serif", codeTheme: "forest", lineHeight: "relaxed", fontScale: "125", contrast: "increased" });
    expect(importLook(JSON.stringify({ "pheme-appearance": 2, imageData: "not-a-picture" })).ok).toBe(false);
  });

  it("tunes text toward a contrast target on the same colours", () => {
    const tuned = tunedForeground("#777777", "#ffffff", 4.5);
    const ratio = pairContrast(tuned, "#ffffff");
    expect(ratio).toBeGreaterThanOrEqual(4.5);
    const soft = pairContrast(tunedForeground("#000000", "#ffffff", 3), "#ffffff") ?? 0;
    const hard = pairContrast(tunedForeground("#000000", "#ffffff", 7), "#ffffff") ?? 0;
    expect(soft).toBeLessThan(hard);
    expect(hard).toBeGreaterThanOrEqual(7);
    expect(syntaxColors("ink", false)?.keyword).toMatch(/^#/);
    expect(syntaxColors("app", true)).toBeNull();
    expect(syntaxColors("contrast", true)?.fg).toBe("#ffffff");
  });
});
