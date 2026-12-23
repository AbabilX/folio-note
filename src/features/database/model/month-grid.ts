import type { DatabaseRow } from "../../../lib/types";
import { findColumn, type Column } from "./field-ref";
import { readValue } from "./read-value";

const DAY = 86_400_000;
const FALLBACK_WEEK_START = 1;

type LocaleWithWeek = Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };

const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`);

export function addDays(day: string, count: number): string {
  return toDay(toTime(day) + count * DAY);
}

export function weekdayOf(day: string): number {
  return new Date(toTime(day)).getUTCDay() || 7;
}

export function startOfWeek(day: string, weekStart: number): string {
  return addDays(day, -((weekdayOf(day) - weekStart + 7) % 7));
}

export function weekStartFor(locale: string = new Intl.DateTimeFormat().resolvedOptions().locale): number {
  try {
    const found = new Intl.Locale(locale) as LocaleWithWeek;
    return (found.getWeekInfo?.() ?? found.weekInfo)?.firstDay ?? FALLBACK_WEEK_START;
  } catch {
    return FALLBACK_WEEK_START;
  }
}

export function monthGrid(year: number, month: number, weekStart: number): string[][] {
  const first = startOfWeek(toDay(Date.UTC(year, month - 1, 1)), weekStart);
  return Array.from({ length: 6 }, (_, week) => Array.from({ length: 7 }, (_, day) => addDays(first, week * 7 + day)));
}

export function placeRows(rows: DatabaseRow[], columns: Column[], dateRef: string | null): Map<string, DatabaseRow[]> {
  const column = findColumn(columns, dateRef ?? "date");
  const placed = new Map<string, DatabaseRow[]>();
  if (!column) return placed;
  for (const row of rows) {
    const value = readValue(row, column);
    if (value.kind !== "date" || !value.date) continue;
    const onDay = placed.get(value.date);
    if (onDay) onDay.push(row);
    else placed.set(value.date, [row]);
  }
  return placed;
}
