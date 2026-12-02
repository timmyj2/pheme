import type { View } from "./router.ts";
import type { ChatRow } from "./api.ts";
import { Inbox } from "./Inbox.tsx";
import { IconBrain, IconClipboardList, IconClock, IconMessage, IconSettings, IconSparkles } from "./lib/icons.ts";
import { PhemeMark } from "./logo.tsx";

const ITEMS: { view: View; label: string; title: string; icon: typeof IconMessage }[] = [
  { view: "chat", label: "Chats", title: "Chats (sessions)", icon: IconMessage },
  { view: "agents", label: "Agents", title: "Agents", icon: IconBrain },
  { view: "skills", label: "Capabilities", title: "Capabilities (skills and memory)", icon: IconSparkles },
  { view: "prompts", label: "Prompts", title: "Prompts", icon: IconClipboardList },
  { view: "jobs", label: "Routines", title: "Routines (scheduled jobs)", icon: IconClock },
  { view: "settings", label: "Settings", title: "Settings", icon: IconSettings },
];

/** Slim icon rail. Hidden on a narrow window; those links stay in the sidebar drawer. */
export function IconRail({ view, attention, chats, onView, onOpenChat }: { view: View; attention: boolean; chats: ChatRow[]; onView: (v: View) => void; onOpenChat: (id: string) => void }) {
  return (
    <nav className="icon-rail" aria-label="Main">
      <PhemeMark size={26} />
      {ITEMS.filter((item) => item.view !== "settings").map((item) => {
        const on = view === item.view || (item.view === "skills" && (view === "memory"));
        const Icon = item.icon;
        return (
          <button key={item.view} type="button" className="rail-btn" aria-current={on ? "page" : undefined} aria-label={item.title} title={item.title} onClick={() => onView(item.view)}>
            <Icon className="size-4" aria-hidden="true" />
            <span>{item.label}</span>
            {item.view === "jobs" && attention && <span className="rail-dot" aria-label="A routine needs a look" />}
          </button>
        );
      })}
      <Inbox chats={chats} onOpenChat={onOpenChat} onOpenJobs={() => onView("jobs")} />
      {ITEMS.filter((item) => item.view === "settings").map((item) => {
        const Icon = item.icon;
        const on = view === item.view;
        return (
          <button key={item.view} type="button" className="rail-btn" aria-current={on ? "page" : undefined} aria-label={item.title} title={item.title} onClick={() => onView(item.view)}>
            <Icon className="size-4" aria-hidden="true" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
