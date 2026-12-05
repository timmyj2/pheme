Pheme 0.14.0. A chat can pick a branch or a worktree before the first message, and the Changes panel can merge that work back.

## What changed

- Before the first message in a git project, choose Stay, a new branch, or a new worktree. Main, master, and a detached HEAD are marked. Uncommitted changes can be carried or stashed. They are not discarded.
- A worktree is a second folder next to the repo. The chat then works there. Merge it back with a fast-forward or a normal merge. A conflict stops the merge. Remove it after a commit or a stash. The branch is deleted only if it is already merged.
- The branch name sits at the top of the chat. The Changes panel lists every worktree.

## Install on a new computer

1. `node -v` must be v22.12 or higher.
2. `npm i -g @github/copilot@1.0.112`
3. Run `copilot`, then type `/login`.
4. Download `pheme-v0.14.0.zip` from https://github.com/timmyj2/pheme/releases/latest and unzip it (for example to `C:\Users\<you>\pheme`). If Windows blocks the zip, Unblock it in Properties first.
5. In that folder run `start-pheme.cmd doctor`. Expect `PASS` (a models `WARN` is fine).
6. Double-click `start-pheme.cmd` each time you want Pheme. On a Mac, use `node pheme.mjs`.

## Updating

Download the newer zip and unzip it over the old folder, or replace the folder. Chats, skills, and memory live in `%USERPROFILE%\.pheme` on Windows and `~/.pheme` on a Mac, and they are kept. Each computer has its own `.pheme`. Chats do not sync between machines.
