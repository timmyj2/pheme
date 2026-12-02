/** Starting points for a routine. They only fill the form; nothing is saved until Create. */

export interface RoutineTemplate {
  id: string;
  label: string;
  name: string;
  prompt: string;
  kind: "daily" | "interval" | "once";
  time?: string;
  everyMinutes?: number;
}

export const ROUTINE_TEMPLATES: RoutineTemplate[] = [
  { id: "blank", label: "Blank", name: "", prompt: "", kind: "daily", time: "09:00" },
  {
    id: "morning",
    label: "Morning note",
    name: "Morning note",
    prompt: "Look at the project folder and write a short note: what changed, and the single next useful step. Do not edit files.",
    kind: "daily",
    time: "08:00",
  },
  {
    id: "weekly",
    label: "Weekly review",
    name: "Weekly review",
    prompt: "Read the skills and memory. Say which entries look stale or overlapping. Do not delete or archive anything.",
    kind: "interval",
    everyMinutes: 10080,
  },
];
