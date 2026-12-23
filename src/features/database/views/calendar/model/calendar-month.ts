import { addDays, monthGrid } from "../../../model/month-grid";

const STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };

export function monthOf(day: string): string {
  return day.slice(0, 7);
}

export function shiftMonth(month: string, count: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + count, 1)).toISOString().slice(0, 7);
}

export function weeksOf(month: string, weekStart: number): string[][] {
  const [year, number] = month.split("-").map(Number);
  return monthGrid(year, number, weekStart).filter((week) => week.some((day) => monthOf(day) === month));
}

const named = (day: string, locale: string | undefined, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(Date.parse(`${day}T00:00:00Z`));

export function monthLabel(month: string, locale?: string): string {
  return named(`${month}-01`, locale, { month: "long", year: "numeric" });
}

export function weekdayLabels(week: string[], locale?: string): string[] {
  return week.map((day) => named(day, locale, { weekday: "short" }));
}

export function dayLabel(day: string, locale?: string): string {
  return named(day, locale, { weekday: "long", day: "numeric", month: "long" });
}

export function dayAfterArrow(day: string, key: string): string | null {
  return key in STEPS ? addDays(day, STEPS[key]) : null;
}
