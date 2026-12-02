import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DiffLines } from "../src/components/tool/diff-lines.tsx";
import { CodeCard, fenceStillOpen } from "../src/components/chat/code-card.tsx";
import { activitySummary, groupTurns } from "../src/components/thread/turns.ts";
import { buildBlocks } from "../src/blocks.ts";
import type { SeqEvent } from "../src/api.ts";
import { Transcript } from "../src/Transcript.tsx";
import { TID } from "../src/testids.ts";

const ev = (e: object, seq: number): SeqEvent => ({ ...e, seq, ts: 1_000 + seq * 1000 }) as SeqEvent;

describe("activity block", () => {
  it("summarises a finished turn as thought time and tool count", () => {
    const events = [
      ev({ type: "user", text: "fix it" }, 1),
      ev({ type: "reasoning", id: "r", text: "look", ms: 12000 }, 2),
      ev({ type: "tool_start", id: "a", name: "bash", args: { command: "npm test" } }, 3),
      ev({ type: "tool_end", id: "a", name: "bash", ok: true, result: "ok" }, 4),
      ev({ type: "tool_start", id: "b", name: "view", args: { path: "a.ts" } }, 5),
      ev({ type: "tool_end", id: "b", name: "view", ok: true, result: "x" }, 6),
      ev({ type: "tool_start", id: "c", name: "edit", args: { path: "a.ts", old_str: "a", new_str: "b" } }, 7),
      ev({ type: "tool_end", id: "c", name: "edit", ok: true, result: "edited" }, 8),
      ev({ type: "message", text: "Done" }, 9),
    ];
    const [turn] = groupTurns(buildBlocks(events));
    expect(activitySummary(turn)).toBe("Thought for 12s, ran 3 tools");
    render(<Transcript events={events} streaming="" busy={false} loaded thinking={null} pending={[]} onAnswer={() => {}} onCopy={() => {}} onRetry={() => {}} onDismissPending={() => {}} onResendPending={() => {}} onSuggest={() => {}} />);
    expect(screen.getByTestId("activity-block")).toHaveTextContent("Thought for 12s, ran 3 tools");
    expect(screen.queryByTestId("message-nav")).toBeNull();
  });

  it("numbers diff lines and badges an open code fence", () => {
    render(<DiffLines diff={"--- a.ts\n+++ a.ts\n-old\n+new\n"} />);
    const lines = screen.getAllByTestId(TID.diffLine);
    expect(lines[2]).toHaveTextContent("1");
    expect(lines[2]).toHaveTextContent("old");
    expect(lines[3]).toHaveTextContent("1");
    expect(lines[3]).toHaveTextContent("new");
    expect(fenceStillOpen("```ts\nconst n = 1")).toBe(true);
    expect(fenceStillOpen("```ts\nconst n = 1\n```")).toBe(false);
    render(<CodeCard code="const n = 1" writing>const n = 1</CodeCard>);
    expect(screen.getByTestId("code-writing")).toHaveTextContent("Writing");
  });
});
