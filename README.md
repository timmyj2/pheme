# Pheme

![Pheme: the tab strip, Sessions and Agents rail, a chat with a markdown reply, and the status bar (demo data)](docs/screenshot.png)

A local web app for agentic work on top of [GitHub Copilot CLI](https://github.com/github/copilot-cli):
chat with a session list, skills and memory that improve themselves, sub-agents, scheduled jobs, and approval cards before anything risky runs.

- Runs on your own machine only (`127.0.0.1`, per-launch token), using your existing Copilot CLI sign-in.
- Ships as one ready-to-run file: `pheme.mjs` plus `start-pheme.cmd`. No `npm install` where it runs.
- Works on Windows and macOS. All data lives in `~/.pheme` (`%USERPROFILE%\.pheme` on Windows), never in the repo.

## On your work computer (Windows): step by step

**One-time setup**

1. **Check Node.** Press the Windows key, type `cmd`, press Enter. In the black window type `node -v` and press Enter. You need `v22.12` or higher. If it says something older or "not recognized", ask IT for a newer Node.
2. **Install Copilot CLI (the exact version).** In the same window type:
   ```
   npm i -g @github/copilot@1.0.112
   ```
3. **Sign in to Copilot.** Type `copilot` and press Enter. When it starts, type `/login` and follow the steps in your browser. Then close it (press Ctrl+C twice).
4. **Download Pheme.** Open https://github.com/timmyj2/pheme/releases/latest, scroll to **Assets**, and click `pheme-v0.13.0.zip`.
5. **Unzip it.** Right-click the zip, choose **Extract All**, and pick a folder you'll remember, for example `C:\Users\<you>\pheme`. If Windows blocks the files, right-click the zip first, choose **Properties**, tick **Unblock**, click OK, then extract.
6. **Check everything works.** Open the unzipped `pheme-v0.13.0` folder, click its address bar, type `cmd` and press Enter. Then type `start-pheme.cmd doctor` and press Enter. Every line should say `PASS` (a `WARN` about models is fine). If a line says `FAIL`, it tells you what to fix.

**Every day**

1. Double-click `start-pheme.cmd`. A black window opens and your browser opens Pheme.
2. Leave the black window open while you use Pheme. Closing it (or pressing Ctrl+C in it) stops Pheme.
3. If the browser doesn't open, copy the `Open: http://127.0.0.1:...` link from the black window into your browser. Use that exact link, because it contains a one-time key that changes each time you start Pheme.

**Good to know**

- Pheme asks before it runs a command or edits a file. Click **Allow once**, **Allow for this chat** or **Deny**.
- Your chats, skills and memory are saved in `C:\Users\<you>\.pheme`. Nothing is sent anywhere except to Copilot.
- To update, download the newer zip and unzip it over the old folder. Your data stays where it is.
- If Pheme says your Copilot CLI is "newer than this build understands", run step 2 again.

**On your Mac or any other machine**, the steps are the same except you start it with `node pheme.mjs` instead of `start-pheme.cmd`.

Try it without Copilot: `node pheme.mjs --fake` (a scripted fake engine; type `steps 10`, `run ls`, `remember I like tea`, `parallel a|b|c`, `think about X` for a reasoning block, intent, todos, progress and a title).

Options: `--port <n>`, `--no-open`, `--data-dir <path>`, `--fake`.

## Screenshots

Demo data in fake mode, not real chats.

| | |
|---|---|
| ![Changes panel: branch, changed files and the commit box](docs/screenshots/changes.png) **Changes:** pick files, commit, push, open a pull request. | ![Approval card with Reject, Allow this session and Run](docs/screenshots/approval.png) **Approvals:** nothing risky runs until you say so. |
| ![Capabilities page: skills as cards, with Memory, Prompts and Agents tabs](docs/screenshots/capabilities.png) **Capabilities:** skills, memory, prompts and agents. | ![Settings: model, chat, appearance, notifications, shortcuts, backup, safety and learning loops](docs/screenshots/settings.png) **Settings:** searchable, grouped on the left. | ![Theme studio: palette colours, a contrast check and a live preview](docs/screenshots/appearance.png) **Theme studio:** edit the palette, check contrast, and preview it. | ![Activity block collapsed to a thought summary, with a file diff](docs/screenshots/activity.png) **Activity:** one block per reply. Open it for the tools, the diff and the shell result. | ![Welcome, with suggestion chips](docs/screenshots/welcome.png) **Welcome:** a new chat offers a few ways to start. |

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

Layout: `packages/server` (engines, API, stores, tools, loops, curator, scheduler, doctor), `packages/ui` (React UI). Decisions made while building are in [`docs/DECISIONS.md`](docs/DECISIONS.md); the plan is [`docs/PLAN.md`](docs/PLAN.md); status is in [`PROGRESS.md`](PROGRESS.md).

## License

MIT. See [`LICENSE`](LICENSE). Portions are adapted from MIT-licensed third-party code;
see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
