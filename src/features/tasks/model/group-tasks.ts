import { daysBetween, isRealDate } from "../../../components/month-picker/model/calendar-date";
import type { TaskEntry } from "../../../lib/types";

export type SectionId = "overdue" | "today" | "week" | "later" | "none" | "done";

export interface TaskSection {
  id: SectionId;
  title: string;
  entries: TaskEntry[];
}

export const DONE_LIMIT = 50;

const TITLES: [SectionId, string][] = [
  ["overdue", "Overdue"],
  ["today", "Today"],
  ["week", "Next 7 days"],
  ["later", "Later"],
  ["none", "No date"],
  ["done", "Done"],
];

function dateOf(entry: TaskEntry): string {
  return entry.date && isRealDate(entry.date) ? entry.date : "";
}

function sectionOf(entry: TaskEntry, today: string): SectionId {
  if (entry.done) return "done";
  const date = dateOf(entry);
  if (!date) return "none";
  const distance = daysBetween(today, date);
  if (distance < 0) return "overdue";
  if (distance === 0) return "today";
  return distance <= 7 ? "week" : "later";
}

function ordered(id: SectionId, entries: TaskEntry[]): TaskEntry[] {
  if (id === "done") return [...entries].sort((a, b) => b.page.updated_at - a.page.updated_at).slice(0, DONE_LIMIT);
  return [...entries].sort((a, b) => dateOf(a).localeCompare(dateOf(b)));
}

export function groupTasks(entries: TaskEntry[], today: string): TaskSection[] {
  const places = entries.map((entry) => sectionOf(entry, today));
  return TITLES.map(([id, title]) => ({ id, title, entries: ordered(id, entries.filter((_, index) => places[index] === id)) })).filter(
    (section) => section.entries.length > 0,
  );
}

export function countDue(entries: TaskEntry[], today: string): number {
  return entries.filter((entry) => ["overdue", "today"].includes(sectionOf(entry, today))).length;
}
