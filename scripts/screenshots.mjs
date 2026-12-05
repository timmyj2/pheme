// Regenerates the README screenshots in docs/screenshots/ from the fake-mode demo data. Usage: npm run screenshots
// Builds first, runs the visual harness (e2e/visual.spec.ts), then copies the shots the README uses. Demo data only, never real chats.
// Set PW_EXECUTABLE_PATH or PW_CHANNEL=chrome if Playwright's own Chromium is not available.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

const win = process.platform === "win32";
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: win });
  if (r.status !== 0) process.exit(r.status || 1);
};
run("npm", ["run", "build"]);
run("npm", ["run", "visual"]);

// harness name -> README file
const shots = { chat: "chat", changes: "changes", capabilities: "capabilities", settings: "settings", approval: "approval", appearance: "appearance", activity: "activity", diff: "diff", welcome: "welcome", inbox: "inbox", items: "items", log: "log", "branch-setup": "branch-setup", "branch-chip": "branch-chip", worktrees: "worktrees", "branch-dark": "branch-dark" };
fs.mkdirSync("docs/screenshots", { recursive: true });
for (const [from, to] of Object.entries(shots)) fs.copyFileSync(`e2e/visual-out/${from}.png`, `docs/screenshots/${to}.png`);
fs.copyFileSync("e2e/visual-out/chat.png", "docs/screenshot.png");
console.log("Updated docs/screenshot.png and docs/screenshots/*.png");
