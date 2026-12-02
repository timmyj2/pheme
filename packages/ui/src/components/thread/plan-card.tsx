// Adapted from beUI (MIT, Copyright (c) 2026 Saurabh Chauhan), todo-list (a plan with a rolling count, rewritten without motion).
import type { TodoItem } from "../../../../server/src/protocol.ts";
import { TID } from "../../testids.ts";

const doneStatus = (s: string) => s === "done" || s === "completed" || s === "complete";

/** The engine's todo list, shown in the transcript while a turn is running. */
export function PlanCard({ items }: { items: TodoItem[] }) {
  if (!items.length) return null;
  const done = items.filter((i) => doneStatus(i.status)).length;
  const finished = done === items.length;
  return (
    <section className="plan-card" data-testid={TID.planCard} aria-label="Plan">
      <header>Plan {finished ? "complete" : ""} {done}/{items.length}</header>
      {!finished && (
        <ul>
          {items.map((item) => (
            <li key={item.id} data-status={item.status}>
              <span className={`plan-mark is-${doneStatus(item.status) ? "done" : item.status === "in_progress" ? "run" : "wait"}`} aria-hidden="true" />
              {item.title}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
