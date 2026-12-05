# Pheme

![Pheme: the tab strip, Sessions and Agents rail, a chat with a markdown reply, and the status bar (demo data)](docs/screenshot.png)

A local web app for agentic work on top of [GitHub Copilot CLI](https://github.com/github/copilot-cli):
chat with a session list, skills and memory that improve themselves, sub-agents, scheduled jobs, and approval cards before anything risky runs.

- Runs on your own machine only (`127.0.0.1`, per-launch token), using your existing Copilot CLI sign-in.
- Ships as one ready-to-run file: `pheme.mjs` plus `start-pheme.cmd`. No `npm install` where it runs.
- Works on Windows and macOS. All data lives in `~/.pheme` (`%USERPROFILE%\.pheme` on Windows), never in the repo.

## Install on a new computer (e.g. at work)

Do this once. You need Node and GitHub Copilot CLI. Pheme itself is a zip. You do not run `npm install` for Pheme.

1. **Check Node.** Open a terminal (`cmd` on Windows: press the Windows key, type `cmd`, press Enter). Type `node -v` and press Enter. You need `v22.12` or higher. If it is older or "not recognized", ask IT for a newer Node.
2. **Install Copilot CLI, this exact version.** In the same window:
   ```
   npm i -g @github/copilot@1.0.112
   ```
3. **Sign in.** Type `copilot` and press Enter. When it starts, type `/login` and finish the steps in the browser. Then close it (Ctrl+C twice).
4. **Download Pheme.** Open https://github.com/timmyj2/pheme/releases/latest, scroll to **Assets**, and click `pheme-v0.14.0.zip`.
5. **Unzip it.** Right-click the zip, choose **Extract All**, and put it somewhere you will remember, for example `C:\Users\<you>\pheme`. The zip contains a folder named `pheme-v0.14.0`; that folder (or a copy of its files) is what you keep. If Windows blocks the files, right-click the zip first, open **Properties**, tick **Unblock**, click OK, then extract.
6. **Check it.** Open that folder, click the address bar, type `cmd`, and press Enter. Type `start-pheme.cmd doctor` and press Enter. Every line should say `PASS`. A `WARN` about models is fine. A `FAIL` line tells you what to fix.
7. **Start it.** Double-click `start-pheme.cmd`. A black window opens and your browser opens Pheme. Leave that window open while you use it. Closing it stops Pheme. If the browser does not open, copy the `Open: http://127.0.0.1:...` line from the black window into the browser. Use that exact link. It has a one-time key that changes every start.
8. **Optional: install as an app.** In Chrome or Edge, use the install icon in the address bar (or the menu, **Install Pheme**). After you have started Pheme once with the launcher, the installed window can open on its own. If the key is out of date, start Pheme again with `start-pheme.cmd`.

**Mac (and anywhere else):** the same steps, except the check is `node pheme.mjs doctor` and each start is `node pheme.mjs`.

Your chats, skills and memory are stored in `%USERPROFILE%\.pheme` on Windows and `~/.pheme` on a Mac. Each computer has its own folder. Chats do not sync between machines.

If Pheme says your Copilot CLI is newer than this build understands, repeat step 2.

## Updating to a new version

1. Download the newer zip from https://github.com/timmyj2/pheme/releases/latest.
2. Unzip it over the old folder, or replace that folder. Keep the same place if you can, so your shortcut still works.
3. Start Pheme the same way as before (`start-pheme.cmd`, or `node pheme.mjs` on a Mac).

Chats, skills and memory stay in `%USERPROFILE%\.pheme` / `~/.pheme`. Replacing the program folder does not delete them. Another computer still has its own `.pheme`, so an update on one machine does not copy chats to the other.

## Screenshots

Demo data in fake mode, not real chats.

| | |
|---|---|
| ![Changes panel: branch, changed files and the commit box](docs/screenshots/changes.png) **Changes:** pick files, commit, push, open a pull request. | ![Approval card with Reject, Allow this session and Run](docs/screenshots/approval.png) **Approvals:** nothing risky runs until you say so. |
| ![Capabilities page: skills as cards, with Memory, Prompts and Agents tabs](docs/screenshots/capabilities.png) **Capabilities:** skills, memory, prompts and agents. | ![Settings: model, chat, appearance, notifications, shortcuts, backup, safety and learning loops](docs/screenshots/settings.png) **Settings:** searchable, grouped on the left. | ![Theme studio: palette colours, a contrast check and a live preview](docs/screenshots/appearance.png) **Theme studio:** edit the palette, check contrast, and preview it. | ![Activity block collapsed to a thought summary, with a file diff](docs/screenshots/activity.png) **Activity:** one block per reply. Open it for the tools, the diff and the shell result. | ![Welcome, with suggestion chips](docs/screenshots/welcome.png) **Welcome:** a new chat offers a few ways to start. | ![Branch setup before the first message](docs/screenshots/branch-setup.png) **Branch setup:** stay, start a branch, or add a worktree. |

## What it does

- **Look and layout:** a slim icon rail (Chats, Agents, Capabilities, Prompts, Routines, Settings), a chat list that can show every chat newest-first or grouped by project, a tab strip (drag to reorder), a floating composer, a docked right panel (**Files** and **Changes**) and a status bar. Settings → Appearance has eight accent colours, light/dark, comfortable/compact spacing, and **Use the previous layout** to go back. Default theme is gold on navy; every control has a visible focus ring and the app honours reduced motion.
- **Chat:** session list with search, pin, archive and projects. Each reply has one activity block: a shimmering status while it works, then a line such as "Thought for 12s, ran 3 tools". File edits open as a diff with line numbers and a live +/− count. Shell calls open as a result card. A code block that is still streaming shows **Writing**. The transcript follows new text only while you are at the latest line; otherwise **Jump to latest** appears. A message rail jumps to an earlier prompt. The composer shows a status line for your branch and changed files. Type while Pheme is replying to queue a follow-up. Shell commands and file edits show an approval card (Allow once / Allow for this chat / Deny). Reads run without asking. Settings has an **Auto-approve all** switch, off by default.
- **Memory:** two small stores (user profile, environment) loaded into every new chat. View and edit them on the Memory page. Every 10 user messages a background review saves new facts.
- **Skills:** reusable procedures in `~/.pheme/skills`. After a turn with 10+ tool steps, a background review saves or patches a skill.
- **Skill curator:** every 7 days (while Pheme is open) overlapping skills are merged and long-unused ones archived. Nothing is deleted; archives live in `skills/.archive`.
- **Agents:** the model can start sub-agents in their own sessions (up to 3 at once) and shows each as a card. **Stop this agent** stops one of them without stopping the chat. Saved agent profiles are also handed to Copilot as custom agents. The rail **Inbox** counts approvals waiting, failed routines and finished background runs. The right panel's **Items** tab lists files, links and attachments from the chat.
- **Routines** (scheduled jobs): daily, every-N-minutes or one-time prompts, including a morning note and a weekly review to start from. Filter them by All, Needs attention, Scheduled or Paused. **Create in chat** drafts the routine with the assistant instead of saving it immediately. They run only while Pheme is open; a missed run happens once at start. A routine can run commands or edit files only if you allowed that when you created it. Appearance also has **Simple** (chat only) and **Advanced** (files and changes stay available), and a **Compact log** that shows one row per tool call.
- **Appearance:** a gallery of themes with a small preview of each, light/dark/system, eight accent colours plus a custom colour, reading width, corners, message style, motion, density, and original backgrounds (gradient, aurora, lattice, spotlight, paper). Separate interface, chat and code fonts (system stacks, plus JetBrains Mono bundled with Pheme), a font scale and line height. Code colours are a small hand-written set. Theme studio edits the palette for the current mode, with a live preview and a contrast slider. A picture background stays in this browser, with strength, blur and panel transparency. Reduced transparency and high contrast are switches. Undo last change restores the previous look, and Copy appearance exports the whole look. All of this stays in this browser. **Ctrl+K** opens the command palette and **Alt+N** starts a new chat.
- **Projects and Git:** give a chat a project folder; Copilot works there. The **Changes** tab in the right panel shows changed files and diffs, and lets you commit (you pick the files and confirm; it never commits on `main` without a new branch, and asks before committing anything that looks like a secret), undo the last commit, push, and open a pull request with the GitHub CLI (`gh`). It never force-pushes. Without `gh`, it offers a link to open the pull request on GitHub.
- **Branches and worktrees:** before the first message in a git project, Pheme asks whether to stay on the current branch, start a new one, or add a worktree. Main, master, and a detached HEAD are shown in amber. A new branch can carry your uncommitted changes or set them aside. A worktree is a second folder next to the repo (`<repo>-worktrees/<branch>`), and that chat then works there. The branch name stays at the top of the chat. The Changes panel lists every worktree, and can merge one back (fast-forward, or a normal merge if the main folder is clean) or remove it. A dirty worktree is not removed until you commit or set the changes aside. Nothing is discarded, and Pheme never force-pushes or commits on main without a new branch.
- **Branches and stash:** switch or create branches from the Changes panel. If a switch would overwrite your unsaved work, Pheme asks first and can set the work aside (stash) for you; restoring is one click. Nothing is ever discarded.
- **Pull request status:** once a pull request is open, the panel shows each check (failing ones first), the review state and whether it can merge. It refreshes while checks are running.
- **Attachments:** attach images (PNG, JPG, GIF, WebP, up to 5 MB) and plain-text or code files (up to 512 KB), by the **+** button in the composer, drag and drop, or pasting a screenshot. Up to 5 per message; text files go into the message itself, so they count toward the model's context (512 KB together at most). Files that look like secrets (`.env`, keys, credentials) are refused. Attachments are sent once any reply in progress has finished.
- **Prompt library:** save messages you reuse (Prompts page, or "Save this message as a prompt" in the composer's saved-prompts list). Insert one from the **+** button (Saved prompts) or by typing `/`. Write `{{like this}}` for a blank; the first one is selected for you to type over. A prompt can be limited to one project folder.
- **Context meter:** a pill that shows how full the model's memory is (for example "105k / 128k"). Open it for the warning and a note that Pheme only knows the total. A running turn can also show a **Plan** card from the model's todo list. Approval cards include **View details**.
- **Install as an app:** in Chrome or Edge, use the install icon in the address bar (or the menu, "Install Pheme"). The installed window remembers the last access key, so after starting Pheme once with the launcher you can open the app directly. If the key is out of date it tells you to start Pheme again. Pheme has no service worker, so nothing is cached.
- **Per-chat model**, **export a chat to Markdown**, and **search inside message text**.
- **Desktop notifications** (reply ready, approval needed), **backup and restore** of all your data, and **settings search**, all in Settings.
- Background reviews use the cheapest model available (changeable in Settings), and Settings shows a usage counter. One switch turns all learning loops off.

## Develop

```
npm install
npm run typecheck && npm run lint && npm test
npm run build          # dist/pheme.mjs
npm run smoke          # runs the built file alone in an empty folder, fake mode
npm run e2e            # browser tests (Playwright); set PW_CHANNEL=chrome to use an installed Chrome
npm run verify         # every check CI runs, in order, stopping at the first failure (add -- --e2e for the browser tests)
npm run check:docs     # versions, README zip name and screenshot files agree
npm run screenshots    # rebuild and retake the README screenshots from demo data
node dist/pheme.mjs --fake
```

`node pheme.mjs --fake` runs a scripted engine with no Copilot account (`steps 10`, `run ls`, `remember I like tea`, `parallel a|b|c`, `think about X`). Options: `--port <n>`, `--no-open`, `--data-dir <path>`, `--fake`.

Layout: `packages/server` (engines, API, stores, tools, loops, curator, scheduler, doctor), `packages/ui` (React UI). Decisions made while building are in [`docs/DECISIONS.md`](docs/DECISIONS.md); the plan is [`docs/PLAN.md`](docs/PLAN.md); status is in [`PROGRESS.md`](PROGRESS.md).

## License

MIT. See [`LICENSE`](LICENSE). Portions are adapted from MIT-licensed third-party code;
see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
