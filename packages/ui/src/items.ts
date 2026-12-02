import type { SeqEvent } from "./api.ts";

export interface ChatItems {
  files: string[];
  links: string[];
  artifacts: string[];
}

const FILE_KEYS = ["path", "file_path", "filePath", "fileName"];

/** Files a turn edited or read, links in the reply, and files the person attached. */
export function itemsFromEvents(events: SeqEvent[]): ChatItems {
  const files = new Set<string>();
  const links = new Set<string>();
  const artifacts = new Set<string>();
  for (const e of events) {
    if (e.type === "tool_start" && e.args && typeof e.args === "object") {
      const args = e.args as Record<string, unknown>;
      for (const key of FILE_KEYS) {
        const value = args[key];
        if (typeof value === "string" && value.trim()) files.add(value.trim());
      }
    }
    if (e.type === "message") {
      for (const match of e.text.matchAll(/https?:\/\/[^\s)<>]+/g)) links.add(match[0]);
    }
    if (e.type === "user") {
      for (const file of e.attachments ?? []) artifacts.add(file.name);
    }
  }
  return { files: [...files], links: [...links], artifacts: [...artifacts] };
}
