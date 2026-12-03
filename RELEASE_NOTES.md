Pheme 0.13.0. This is the first release since 0.3.0. It is the current app: the refreshed window, appearance controls, and the chat tools added in 0.4.0 through 0.13.0.

## What you get

- A tab strip, an icon rail, Capabilities (skills, memory, prompts, agents), a settings page, and a Files and Changes panel. The default theme is gold on navy. **Use the previous layout** is still in Settings, Appearance.
- Routines (scheduled jobs) with templates, filters, and **Create in chat**. Simple mode hides Files and Changes. Advanced is the default.
- Appearance: theme gallery, accents, fonts (including bundled JetBrains Mono), density, Theme Studio, and a picture background stored only in this browser.
- Chat: one activity block per reply ("Thought for 12s, ran 3 tools"), file diffs with line numbers, shell result cards, a **Writing** badge on code that is still streaming, **Jump to latest**, and a message rail.
- Plan card, approval details, and a context pill. The rail **Inbox** counts approvals, failed routines, and finished runs. The **Items** tab lists files, links, and attachments. **Compact log** is one row per tool call. **Stop this agent** stops one parallel sub-agent.
- Welcome chips on a new chat.

## Install on a new computer

1. `node -v` must be v22.12 or higher.
2. `npm i -g @github/copilot@1.0.112`
3. Run `copilot`, then type `/login`.
4. Download `pheme-v0.13.0.zip` from https://github.com/timmyj2/pheme/releases/latest and unzip it (for example to `C:\Users\<you>\pheme`). If Windows blocks the zip, Unblock it in Properties first.
5. In that folder run `start-pheme.cmd doctor`. Expect `PASS` (a models `WARN` is fine).
6. Double-click `start-pheme.cmd` each time you want Pheme. On a Mac, use `node pheme.mjs`.
7. Optional: in Chrome or Edge, choose **Install Pheme**.

## Updating

Download the newer zip and unzip it over the old folder, or replace the folder. Chats, skills, and memory live in `%USERPROFILE%\.pheme` on Windows and `~/.pheme` on a Mac, and they are kept. Each computer has its own `.pheme`. Chats do not sync between machines.
