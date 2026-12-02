import { describe, expect, it } from "vitest";
import { itemsFromEvents } from "../src/items.ts";
import type { SeqEvent } from "../src/api.ts";

const ev = (e: object, seq: number): SeqEvent => ({ ...e, seq, ts: seq }) as SeqEvent;

describe("chat items", () => {
  it("collects files, links and attachments from a turn", () => {
    const items = itemsFromEvents([
      ev({ type: "user", text: "go", attachments: [{ id: "a", name: "notes.md", kind: "text", mime: "text/markdown", size: 4 }] }, 1),
      ev({ type: "tool_start", id: "e", name: "edit", args: { path: "src/game.ts" } }, 2),
      ev({ type: "message", text: "See https://example.com/docs and src is done." }, 3),
    ]);
    expect(items.files).toEqual(["src/game.ts"]);
    expect(items.links).toEqual(["https://example.com/docs"]);
    expect(items.artifacts).toEqual(["notes.md"]);
  });
});
