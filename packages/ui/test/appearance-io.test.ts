import { describe, expect, it } from "vitest";
import { importLook, parseThemeImport } from "../src/appearance.ts";

describe("theme import", () => {
  it("accepts a small file with hex colours", () => {
    const r = parseThemeImport(JSON.stringify({ "pheme-theme": 1, name: "Mine", dark: { background: "#111111", foreground: "#ffffff", accent: "#119a63" } }));
    expect(r.ok).toBe(true);
  });
  it("rejects a bad colour, an unknown key and a huge file", () => {
    expect(parseThemeImport(JSON.stringify({ "pheme-theme": 1, name: "Mine", dark: { background: "red", foreground: "#ffffff", accent: "#119a63" } })).ok).toBe(false);
    expect(parseThemeImport(JSON.stringify({ "pheme-theme": 1, name: "Mine", extra: 1, dark: { background: "#111111", foreground: "#ffffff", accent: "#119a63" } })).ok).toBe(false);
    expect(parseThemeImport("x".repeat(9000)).ok).toBe(false);
    expect(parseThemeImport("{").ok).toBe(false);
  });
  it("import of a theme file does not throw", () => {
    const r = importLook(JSON.stringify({ "pheme-theme": 1, name: "Mine", light: { background: "#ffffff", foreground: "#111111", accent: "#2563eb" } }));
    expect(r.ok).toBe(true);
  });
});
