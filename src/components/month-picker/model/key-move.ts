import { addDays, addMonths } from "./calendar-date";

const DAY_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
const MONTH_STEPS: Record<string, number> = { PageUp: -1, PageDown: 1 };

export function dateForKey(date: string, key: string): string | null {
  if (key in DAY_STEPS) return addDays(date, DAY_STEPS[key]);
  if (key in MONTH_STEPS) return addMonths(date, MONTH_STEPS[key]);
  return null;
}
