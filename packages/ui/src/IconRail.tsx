import type { View } from "./router.ts";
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
export function IconRail({ view, attention, onView }: { view: View; attention: boolean; onView: (v: View) => void }) {
  return (
    <nav className="icon-rail" aria-label="Main">
      <PhemeMark size={26} />
      {ITEMS.map((item) => {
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
    </nav>
  );
}
