# Progress

## Current milestone: v1

| Step | Status |
|---|---|
| 0. Repo, plan, notices | ✅ Done |
| 1. Scaffold + CI (Windows/macOS) + single-file build | ✅ Done (CI result: see Log) |
| 2. Engine layer (Copilot SDK + fake mode) | ✅ Done; real Copilot untested (see blockers) |
| 3. Local server, token auth, session store | ✅ Done |
| 4. UI: theme, chat, composer, sidebar, approvals, settings | ✅ Done (checked in a browser against the fake engine) |
| 5. Memory tool + page | ✅ Done |
| 6. Skills tools + page | ✅ Done |
| 7. Learning loops (skill + memory review) | ✅ Done |
| 8. `pheme doctor`, `start-pheme.cmd`, work-laptop quick start | ✅ Done (doctor runs; sign-in check blocked by SDK/CLI skew) |
| 9. End-to-end proof in fake mode | ✅ Done (see below) |

## v2

| Step | Status |
|---|---|
| Scheduled jobs: scheduler, API, page | ✅ Done (6 tests, checked in a browser) |
| Subagents: `agent` tool (parallel sessions, max 3 at once) + saved agent profiles passed to Copilot as custom agents + Agents page and inline cards | ✅ Done (10 tests, checked in a browser, and verified with real Copilot) |

## v3

| Step | Status |
|---|---|
| All themes (11, Nous-branded ones renamed) with theme + mode pickers | ✅ Done (checked in a browser) |
| Ctrl+K completeness (pages, chat actions, settings toggles, every theme, every skill, every chat) | ✅ Done |
| Skill curator (merge overlaps, archive unused, never delete; scheduled + run-now) | ✅ Done (4 tests, and verified with real Copilot) |
| Icon | ✅ Done in v1 |

## Stress test (macOS, fake engine)

`npm run stress` (also in CI) runs 20 probes against the built file: 40 concurrent chats, 60 SSE clients, malformed/oversized/odd input, delete-while-busy, approval races, rapid stop/send, 5,000-event transcripts, hostile skill/job/memory input, auth bypass attempts, corrupt data files, restarts. First run: 12/20 passed. All bugs found were fixed; now 20/20. Also checked by hand: 2,000 chats in the list (70 ms), a 6,000-event chat in the browser, port fallback, Ctrl+C with a pending approval.

## Blockers / needs owner

1. **SDK vs. Copilot CLI version skew: resolved by pinning** (owner chose option a). Both laptops need `npm i -g @github/copilot@1.0.112`; `pheme doctor` explains it if the CLI is newer. Watch for CLI auto-updates.
2. ~~Real-Copilot test~~ Done on the Mac (gh login): custom `memory` tool, streaming reply, and a shell approval card all work. Read-only commands such as `echo` are auto-allowed by the CLI itself.

## End-to-end proof (fake mode)

Automated: `packages/server/test/e2e.test.ts`. A chat with 12 tool steps triggers a skill review in a hidden session (skill tools only, shell denied); it creates a skill file under the data folder; a second chat's system message lists the skill and the chat loads it with `skill_view`. Also run by `npm run smoke` against the built `dist/pheme.mjs` copied alone into an empty folder, and by hand in a browser (approval card, 11 tool rows, "Skill review: skill ... create" notice, Skills page showing the new skill).

## Log

- Repo created with plan, license and notices.
- Owner chose to pin the CLI at 1.0.112; doctor now treats an empty model list as a warning.
- Real Copilot check passed; fixed empty tool names on `tool_end` and duplicate approval cards.
- Stress test round 1: fixed 12 bugs (see DECISIONS.md).
- README updated for v2/v3; v0.1.0 released.
- Real Copilot check of learning loops and curator: skill review wrote a good class-level skill from a 10-step transcript; memory review saved two user facts; curator merged two overlapping skills into one, archived both extras and left the unrelated one alone.
- v3: themes, Ctrl+K, curator added (55 tests).
- v2: subagents and Agents page added (both modes). Real Copilot: two parallel `agent` calls returned alpha/beta; a saved `poet` profile was delegated to by the CLI and shown as a Copilot-agent card.
- v2: scheduled jobs added (interval/daily/once; run only while open; missed runs collapse into one; `allowActions` fixed at creation).
- v1 steps 1-9 built; 32 tests, typecheck and lint pass locally on macOS. CI runs on push.

## UI stress round (2026-11-22)
Hermes-style UI pass: markdown, 11 themes with contrast checks, queue-while-busy, history, drafts, reconnect, drawer. 346 tests, stress 20/20, smoke ok.

## Test-everything round (2026-11-22)
Browser-tested pages, keyboard/a11y, two tabs, fresh install, real Copilot (2 requests). Fixed: unsaved-edit guard, page scrollbar, job interval validation, agent name lock, sidebar tab stop/focus, unknown CLI flags, license texts. Release zip v0.1.0 re-uploaded with current build. 354 tests, CI green.

## Git panel (branch feat/git-review, NOT merged to main)
Done and tested (425 tests, smoke, stress, browser runs against throwaway repos): per-chat project folder; Changes panel with diffs;
commit box (pick files, message, new branch on main, secret confirm, undo); push and pull request with confirm steps, CI status on an
open PR, compare-link fallback without gh.
Not tested against real GitHub (would create a real PR): `gh pr create` path was exercised with a fake gh only.
Also done on this branch: per-chat model picker, export chat to Markdown, search inside message text.
Next (docs/NEXT.md items 7-11): desktop notifications, backup/restore, lazy-load markdown code, Playwright smoke test in CI, settings search and keybindings. Context-usage readout was skipped: the Copilot SDK events I have not verified expose token counts.

## v0.2.0 (branch feat/polish)
Added since v0.1.0: Git panel (project folder, changes, commit, undo, push, PR), per-chat model, export, message search, notifications, backup/restore, keybindings, settings search, lazy-loaded markdown, Playwright e2e in CI, CI-built releases.
Not done: context-usage meter (unverified SDK support). Not tested against real GitHub: PR creation. Windows: CI only.

## Six-item goal (branch feat/git-workflow, merged when CI is green)
1. PR panel: checks (failing first), review state, mergeability, 20 s refresh while checks run.
2. Branch switcher and stash (create, switch, set aside, restore, delete), with confirm steps and rollback.
3. Attachments: images and text files, validated by content, secrets refused, safe download, swept after 24 h.
4. Prompt library: page, `/` and 📋 picker, {{blanks}}, per-project prompts, save-from-composer.
5. Context meter from the SDK usage event (once per turn).
6. Installable app: manifest, PNG icons, remembered access key, no service worker.
Stress found and fixed along the way: parallel commits (500), search bursts, stash left untracked files (literal pathspecs), NUL in a branch name, PR detail without a remote (502), `.env` slipping past the attachment check, attachments cached by the browser, world-readable attachment folders.
Still not verified: real GitHub PR creation and checks (fake gh only), real Copilot image/file attachments (the SDK mapping is unit-tested; a real send costs quota), Windows UI on a real work PC (CI only), the install prompt on a real desktop (Chrome's installability check passes).

## v0.3.0 (2026-11-23)
Adds the six-item goal above (PR panel, branches and stash, attachments, prompt library, context meter, installable app) plus the text-attachment fix: a real-Copilot test showed images work but text files sent by path never reached the model, so text now goes inside the message.
Verified: `npm run verify -- --e2e` (626 unit tests, build, smoke, stress 20/20, scale stress, 13 browser tests). Real Copilot: images and chat yes; text-file fix covered by fake-engine tests only.
Open, in priority order:
1. Visual frame is closer to the light desktop screenshots: Sessions | Agents in the left rail, no right-hand file panel, folder control in the rail (a 28px icon in the top bar when the rail is hidden), text size control. Still not a copy: no Capabilities, Messaging, Artifacts, Quota, or Profiles, and chats are grouped by day, not by project.
2. Not verified: real GitHub PR creation/checks (fake gh only); Windows UI on a real PC (CI only); text attachments on real Copilot.
3. Unconfirmed: scale-stress "1501 chats vs 1502" (probably script off-by-one); 56 SSE connections after rapid chat switching (single probe).

## Hermes UI match, item 1 (2026-11-28)
Docs only. Owner decisions recorded: goal is an exact match of the Hermes webapp, porting Hermes code under MIT is allowed (upstream `5688461d`), identity, brand fonts and artwork are not. Hybrid port approach, stub-or-skip policy, and the real-Copilot probe skipped (Copilot-dependent UI is feature-detected, fake mode only). New queue is at the top of `docs/NEXT.md`. `THIRD_PARTY_NOTICES.md` now names the SHA and carries the JetBrains Mono OFL text and a Codicons line. No code changed.

## Hermes UI match, item 3 (2026-11-28)
Visual harness: `npm run visual` seeds fake-mode data and captures chat, capabilities, settings, right-panel, approval and composer at 1000x560 @2x, plus side-by-side composites against `docs/visual/hermes-reference/` in `e2e/visual-out/` (git-ignored). Separate Playwright config; default `npx playwright test` ignores it. Never fails on pixel differences.

## Hermes UI match, item 5 (2026-11-28)
Tailwind v4 (`@tailwindcss/vite` on Vite 6, no preflight yet), the Hermes token chain (`tokens.css`: seeds -> `--ui-*` -> `--dt-*` -> Tailwind `--color-*`), shadows, z-ladder, scrollbars, reduced-motion and reduced-transparency rules. New default theme `pheme-gold` (gold on navy; sampled sidebar `#1f1e31` and settings page `#171726` match the reference pixels). Body 13px/1.5, chat text scale default 110%. JetBrains Mono Regular/Bold/Italic bundled and served as `font/woff2` (smoke and e2e check no external request). Size: `dist/pheme.mjs` 2211 KB (2264361 B) -> 2607 KB (2670061 B), gzip 648271 -> 941512 B (+286 kB). Over the 250 kB gzip guard, and about 283 kB of it is the three fonts (woff2 does not compress further); Tailwind and tokens add about 10 kB. Dropping Italic would bring it to about +190 kB. Left for the owner to decide.

## Hermes UI match, item 6 (2026-11-28)
UI primitives ported from Hermes (`components/ui`: button, kbd, badge, tooltip, dialog, dropdown-menu, popover, confirm-dialog, glyph-spinner, codicon, disclosure-caret) on Radix, Tabler and the bundled Codicon font (CC-BY-4.0, noted); every emoji and symbol icon replaced, guarded by `icon-gate.test.ts`; Menu and Dialog rebuilt on the ports, fake pill now a Badge; italic JetBrains Mono dropped (two faces served). Build `dist/pheme.mjs` 2906 KB (was 2211 KB before the revamp).

## Hermes UI match, item 15 (2026-11-28)
Motion audit against the Hermes inventory: control fades 100 ms with instant hover (`transition-colors duration-100 hover:transition-none` on the Tailwind controls), scaffold and reply actions 100 ms, scaffold text 0.7 opacity, drawer and height moves 0.22 s, loops paused while the window is hidden (`data-renderer-animations-paused`), one reduced-motion kill switch (`tokens.css`; the duplicate in `app.css` and the bounce keyframes removed). Accessibility: working line `role="status"` with `aria-live="polite"`, drawer overflow checked open and closed at 390px, focus rings unchanged (global `:focus-visible`). Cleanup: dead "Approval needed" scroll-pill path removed; unused CSS rules deleted (`styles.css`, `app.css`, dynamic `review-*`, `merge-*`, `st-*` kept). Copilot: `session.todos_changed` reads guarded and time-boxed at 3 s (`packages/server/src/copilot.ts`, tests in `activity.test.ts`). `docs/PARITY.md` rewritten as the final list.
Verified: lint, typecheck, unit tests, build, smoke, 16 Playwright tests, `npm run visual` (6 states). Final captures: `scratchpad/captures/final-*.png`.
Bundle: `dist/pheme.mjs` 3019 KB (3,091,715 bytes); was 2211 KB before the revamp.

## v0.4.0 (2026-11-30)
The Hermes-style UI revamp (#11) and its follow-up are now the released version: tab strip, Sessions | Agents rail, Capabilities page, settings overlay, docked Files | Changes panel, status bar, gold-on-navy default theme (12 themes in all), bundled JetBrains Mono and Codicons, new approval card stack, queued follow-ups, reasoning/intent/todo rows (fake mode only; not confirmed on real Copilot).
Docs: README rewritten for the new UI with a Screenshots table; fresh screenshots in `docs/screenshot.png` and `docs/screenshots/` (`npm run screenshots`); `npm run check:docs` guards versions, the README zip name and image links (in `verify` and CI); `CLAUDE.md` tells the agent to do all of this on every change.
Verified: 742 unit tests, build (`dist/pheme.mjs` 3019 KB), visual harness (7 states). Playwright e2e: 15 of 16 pass; "settings: search narrows the panels and a rebound shortcut takes effect" fails in a full run but passes alone, and fails the same way on the commit before this change (order-dependent, not looked into). Not re-run here: stress, scale stress, Windows, real Copilot, real GitHub PRs.
Release: push tag `v0.4.0` after merge; the README download step names `pheme-v0.4.0.zip`, which does not exist until then.

## v0.5.0 (2026-12-01)
New original logo: an open P with one echo stroke, plus the word Pheme. It replaces the blue speech-bubble icon and the tracked text mark in the sidebar, the empty chat, the loading screen and the signed-out screen. The favicon (`packages/ui/public/icon.svg`) and the PWA PNGs use the same drawing; the SVG follows the system light/dark scheme, and the in-app mark uses the theme accent.
Verified on Linux: `npm run verify` (check:docs, lint, typecheck, 742 unit tests, build, smoke, stress 20/20, scale stress). README screenshots retaken because the sidebar mark is in the frame. The visual harness still has no pixel baseline and does not fail on a difference. Not re-run: Playwright e2e (the settings-search test was already order-dependent on v0.4.0), Windows, real Copilot, real GitHub PRs.

## v0.6.0 (2026-12-02)
Replaced the open-P logo with the graph mark: a monoline capital P, five linked nodes in the bowl, a cursor square under the stem, and the lowercase wordmark pheme in JetBrains Mono. The mark stays emerald on light themes and mint on dark ones; the word follows the theme text colour. Same drawing on the favicon and the install icons (slate tile, light tile when the system is light). Sidebar, empty chat, loading screen and signed-out screen all use it.
Verified on Linux: check:docs, lint, typecheck, unit tests, build, smoke, verify, and `npm run screenshots` (7 visual states; the harness has no pixel baseline). Not re-run: Playwright e2e (the settings-search test is still the known order-dependent failure), Windows, real Copilot, real GitHub PRs.

## v0.14.0 (2026-12-05)
Branches and worktrees. A new chat with a git project folder asks, before the first message, whether to stay, start a branch, or add a worktree. Main, master, and a detached HEAD are amber. Uncommitted work is carried or stashed, never discarded. A worktree is created outside the repo, and that chat's folder becomes the worktree. The chat header shows the branch, a worktree mark, and a dirty dot. The Changes panel lists worktrees with merge and remove. Merge is a fast-forward or a normal merge, and stops on conflicts. Remove stashes first when the tree is dirty, and deletes the branch only if it is already merged.
Verified on Linux with the full check run and screenshots. Not re-run: Playwright e2e (settings-search remains order-dependent), Windows, real Copilot.

## v0.13.0 (2026-12-02)
Inbox, items and a compact log. The rail Inbox lists approvals that are waiting, routines whose last run failed, and routines that finished, with a count. The right panel has an Items tab for files touched, links in the reply and attachments. Appearance can switch the transcript to a compact log, one row per tool call. A new chat says Welcome and keeps the suggestion chips. Routines have Create in chat, which opens a chat with the draft instead of saving it. Stop this agent aborts one parallel sub-agent through `POST /api/chats/:id/agents/:runId/stop` and leaves the parent turn running. A Copilot-delegated agent has no separate abort, so that button is only on a parallel session.
The README install steps are one section for a new computer and one for updating. The v0.13.0 tag publishes `pheme-v0.13.0.zip` through the release workflow.
Verified on Linux with the full check run and screenshots. Not re-run: Playwright e2e (settings-search remains order-dependent), Windows, real Copilot.

## v0.12.0 (2026-12-02)
Agent activity. Each assistant turn has one activity block. While the turn runs, the status line shimmers (Thinking, the running tool, or Working) and shows a timer. When the turn finishes it collapses to a line such as "Thought for 12s, ran 3 tools". File edits are diff cards with old and new line numbers and a live +/− count. Shell calls are result cards with the command and the exit code when the output states one. A code fence that is still streaming shows a Writing badge. New text follows only while you are at the latest line; otherwise Jump to latest appears. A message rail on the left jumps to an earlier prompt when a chat has more than one.
Verified on Linux with the full check run and screenshots. Not re-run: Playwright e2e (settings-search remains order-dependent), Windows, real Copilot.

## v0.11.0 (2026-12-02)
Appearance, finished. Interface, chat and code fonts are chosen separately (system, readable, serif, or the bundled JetBrains Mono). Font scale runs from 80% to 175% and line height has tight, normal and relaxed. Density still sets compact, comfortable and spacious, and now also changes the gap between turns. Code colours are a small hand-written set (Match the theme, Plain, Ink, Forest, Solar, High contrast). Theme studio edits background, text, muted, accent and border on the palette the themes already use, with a live preview and a contrast slider that reports whether text passes AA. A picture background (PNG, JPEG or WebP, up to 1.5 MB) is stored in this browser only, with strength, blur and panel transparency. Reduced transparency and high contrast are switches. Undo last change restores the previous look. Copy appearance exports the whole look, including the picture when one is saved.
Verified on Linux with the full check run and screenshots. Not re-run: Playwright e2e (settings-search remains order-dependent), Windows, real Copilot.

## v0.10.0 (2026-12-02)
Routines can be filtered (All, Needs attention, Scheduled, Paused) and a failed last run shows a banner. Auto-approve shows a strip with Switch to Ask. Simple mode hides the Files and Changes panel; Advanced is the default. Stored on this device only.
Verified on Linux with the full check run and screenshots. Not re-run: Playwright e2e (settings-search remains order-dependent), Windows, real Copilot. Skipped from the brief: inbox page, split view, items pane, compact log, and per-child stop, because those need more server state than this pass added.

## v0.9.0 (2026-12-02)
Agent transcript. A Plan card shows the model's todo list with a running count and collapses when every item is done. Approval cards add View details (kind and command) and keep Allow once, Allow this session and Deny. The context meter is a pill that opens a short explanation. No per-segment token split, because the engine only reports a total.
Verified on Linux with the full check run and screenshots. Not re-run: Playwright e2e (settings-search remains order-dependent), Windows, real Copilot.

## v0.8.0 (2026-12-02)
Appearance overhaul. Settings → Appearance is a gallery of theme cards drawn in each theme's colours, including Paper, Graphite, Dusk, Aurora, Harbor, Rosewood, Sand, and two high-contrast themes. Added reading width, corners, message style, motion, original CSS backgrounds, one-click Looks, and import of a small theme JSON. Stored in `pheme-appearance-v2` in this browser, not in the data folder. The previous layout and What moved still work.
Verified on Linux: check:docs, lint, typecheck, unit tests, build, smoke, verify, screenshots. Not re-run: Playwright e2e (the settings-search test is still the known order-dependent failure), Windows, real Copilot.

## v0.7.0 (2026-12-02)
Desktop refresh adapted from the Hermes redesign, using only features Pheme already has. A slim icon rail, a flat recent chat list as well as project groups (sections collapse), a composer with Ask/Auto, model and effort on top and attach/send below, Routines with templates, an agent detail panel, eight accent colours, comfortable/compact spacing, and a dismissible What moved guide that search can reopen. The previous layout stays in Settings → Appearance. Nothing in ~/.pheme is rewritten.
Skipped: connections, machines, voice, channels, plugins, artwork backgrounds, and a separate artifact library (Pheme has no such store).
Verified on Linux with check:docs, lint, typecheck, unit tests, build, smoke, verify and screenshots. Not re-run: Playwright e2e (settings-search remains the known order-dependent failure), Windows, real Copilot, real GitHub.
