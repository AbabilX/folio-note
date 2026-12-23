export const FIRST_DATE = "1900-01-01";
export const LAST_DATE = "2999-12-31";

const DAY_MS = 86_400_000;

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export function isoDate(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function dateParts(date: string): DateParts {
  const [year, month, day] = date.split("-").map(Number);
  return { year, month, day };
}

function utcTime(date: string): number {
  const { year, month, day } = dateParts(date);
  return Date.UTC(year, month - 1, day);
}

export function isRealDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < FIRST_DATE || date > LAST_DATE) return false;
  return new Date(utcTime(date)).toISOString().startsWith(date);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utcTime(to) - utcTime(from)) / DAY_MS);
}

export function addDays(date: string, days: number): string {
  const next = new Date(utcTime(date) + days * DAY_MS).toISOString().slice(0, 10);
  return isRealDate(next) ? next : date;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function addMonths(date: string, months: number): string {
  const { year, month, day } = dateParts(date);
  const first = new Date(Date.UTC(year, month - 1 + months, 1));
  const nextYear = first.getUTCFullYear();
  const nextMonth = first.getUTCMonth() + 1;
  const next = isoDate(nextYear, nextMonth, Math.min(day, daysInMonth(nextYear, nextMonth)));
  return isRealDate(next) ? next : date;
}

export function weekdayIndex(date: string): number {
  return new Date(utcTime(date)).getUTCDay();
}
