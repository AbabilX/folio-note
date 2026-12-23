import { dateParts, daysInMonth, isoDate, weekdayIndex } from "./calendar-date";

export function monthWeeks(date: string): (string | null)[][] {
  const { year, month } = dateParts(date);
  const blanksBefore = (weekdayIndex(isoDate(year, month, 1)) + 6) % 7;
  const days = Array.from({ length: daysInMonth(year, month) }, (_, index) => isoDate(year, month, index + 1));
  const cells: (string | null)[] = [...Array<null>(blanksBefore).fill(null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, week) => cells.slice(week * 7, week * 7 + 7));
}
