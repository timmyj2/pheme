// Adapted from hermes-agent (MIT, Copyright (c) 2025 Nous Research), apps/desktop/src/components/chat/diff-lines.tsx @ 5688461d
// Rewritten: plain text lines only (no syntax highlighter), so file contents can never inject markup.
import { TID } from "../../testids.ts";
import "./tool.css";

export type DiffKind = "hunk" | "add" | "del" | "ctx";

export function diffKind(line: string): DiffKind {
  if (line.startsWith("@@")) return "hunk";
  if (line.startsWith("+")) return "add";
  if (line.startsWith("-")) return "del";
  return "ctx";
}

/** One line per row, with old and new line numbers, a left rule and a tint for additions and removals. */
export function DiffLines({ diff }: { diff: string }) {
  let oldN = 0;
  let newN = 0;
  const rows = diff.split("\n").map((line) => {
    const kind = diffKind(line);
    if (line.startsWith("---") || line.startsWith("+++") || kind === "hunk") return { line, kind, oldNo: "", newNo: "" };
    if (kind === "add") { newN += 1; return { line, kind, oldNo: "", newNo: String(newN) }; }
    if (kind === "del") { oldN += 1; return { line, kind, oldNo: String(oldN), newNo: "" }; }
    oldN += 1;
    newN += 1;
    return { line, kind, oldNo: String(oldN), newNo: String(newN) };
  });
  return (
    <div className="tool-diff" data-testid={TID.diff} aria-label="Diff">
      {rows.map((row, i) => (
        <span key={i} className={`tool-diff-line ${row.kind}`} data-testid={TID.diffLine} data-kind={row.kind}>
          <span className="tool-diff-num" aria-hidden="true">{row.oldNo}</span>
          <span className="tool-diff-num" aria-hidden="true">{row.newNo}</span>
          <span className="tool-diff-text">{row.line || " "}</span>
        </span>
      ))}
    </div>
  );
}
