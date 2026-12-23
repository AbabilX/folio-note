import { isRealDate } from "../../../components/month-picker/model/calendar-date";
import type { TaskEntry } from "../../../lib/types";
import { DATE_IN_TEXT } from "../../editor/date-chip/date-ranges";

export function taskKey(entry: TaskEntry): string {
  return `${entry.page.id}:${entry.index ?? "page"}`;
}

export function taskLabel(entry: TaskEntry): string {
  const text = entry.text.replace(DATE_IN_TEXT, (found, date: string) => (isRealDate(date) ? "" : found)).replace(/\s+/g, " ").trim();
  if (text) return text;
  return entry.index === null ? "Untitled" : "Untitled task";
}

function fold(text: string): string {
  return text.normalize("NFC").toLowerCase();
}

export function matchesSearch(entry: TaskEntry, query: string): boolean {
  const wanted = fold(query).trim();
  return [taskLabel(entry), entry.page.title].some((text) => fold(text).includes(wanted));
}
