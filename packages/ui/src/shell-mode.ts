/** Which shell is on screen. Stored in this browser only, so it never rewrites chats or settings. */

export type ShellMode = "refresh" | "classic";
const KEY = "pheme-shell";

export function readShell(): ShellMode {
  try {
    return localStorage.getItem(KEY) === "classic" ? "classic" : "refresh";
  } catch {
    return "refresh";
  }
}

export function saveShell(mode: ShellMode): void {
  try { localStorage.setItem(KEY, mode); } catch { /* private mode */ }
  document.documentElement.dataset.shell = mode;
}

export const MOVED_KEY = "pheme-what-moved";

export function whatMovedSeen(): boolean {
  try { return localStorage.getItem(MOVED_KEY) === "seen"; } catch { return false; }
}

export function markWhatMovedSeen(): void {
  try { localStorage.setItem(MOVED_KEY, "seen"); } catch { /* private mode */ }
}
