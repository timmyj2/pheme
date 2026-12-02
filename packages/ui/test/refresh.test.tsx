import { describe, expect, it } from "vitest";
import { filterCommands, type Command } from "../src/Palette.tsx";
import { ACCENTS, applyAppearance, readAccent, saveAccent } from "../src/appearance.ts";
import { ROUTINE_TEMPLATES } from "../src/routine-templates.ts";
import { readShell, saveShell } from "../src/shell-mode.ts";

const go = (): Command[] => [
  { id: "jobs", label: "Go to Routines", hint: "scheduled jobs", run: () => {} },
  { id: "old", label: "Scheduled jobs", hint: "now Routines", run: () => {} },
  { id: "cron", label: "Cron jobs", hint: "now Routines", run: () => {} },
  { id: "sessions", label: "Sessions", hint: "now Chats", run: () => {} },
];

describe("refresh names", () => {
  it("the command palette still finds the old words", () => {
    expect(filterCommands(go(), "cron").map((c) => c.id)).toEqual(["cron"]);
    expect(filterCommands(go(), "scheduled").map((c) => c.id)).toContain("old");
    expect(filterCommands(go(), "sessions").map((c) => c.id)).toEqual(["sessions"]);
  });

  it("routine templates include a blank and a daily note", () => {
    expect(ROUTINE_TEMPLATES.map((t) => t.id)).toEqual(["blank", "morning", "weekly"]);
    expect(ROUTINE_TEMPLATES.find((t) => t.id === "morning")?.kind).toBe("daily");
  });
});

describe("appearance", () => {
  it("saves an accent and paints it, then clears back to the theme", () => {
    saveAccent("green");
    expect(readAccent()).toBe("green");
    expect(document.documentElement.dataset.accent).toBe("green");
    expect(document.documentElement.style.getPropertyValue("--dt-primary")).toBe("#119a63");
    saveAccent("");
    expect(readAccent()).toBe("");
    expect(document.documentElement.dataset.accent).toBeUndefined();
    expect(ACCENTS).toHaveLength(8);
  });

  it("the classic shell is a local switch", () => {
    saveShell("classic");
    expect(readShell()).toBe("classic");
    expect(document.documentElement.dataset.shell).toBe("classic");
    saveShell("refresh");
    expect(readShell()).toBe("refresh");
    applyAppearance();
  });
});
