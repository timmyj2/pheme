import { markWhatMovedSeen } from "./shell-mode.ts";

const ROWS: [string, string][] = [
  ["Sessions", "Chats"],
  ["Scheduled jobs", "Routines"],
  ["Skills page", "Capabilities"],
  ["Saved agents", "Agents, each with its own instructions"],
];

/** One-time map of the old names. Reopen it from Settings or the command palette. */
export function WhatMoved({ onClose }: { onClose: () => void }) {
  const close = () => { markWhatMovedSeen(); onClose(); };
  return (
    <div className="what-moved" role="dialog" aria-labelledby="what-moved-title">
      <div className="what-moved-card">
        <h2 id="what-moved-title">What moved</h2>
        <p className="muted">The same things, with shorter names. Search still finds the old words.</p>
        <ul>
          {ROWS.map(([from, to]) => (
            <li key={from}><span>{from}</span><span aria-hidden="true">→</span><strong>{to}</strong></li>
          ))}
        </ul>
        <button type="button" className="btn primary" onClick={close}>Got it</button>
      </div>
    </div>
  );
}
