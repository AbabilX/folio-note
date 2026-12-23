import { addDays, startOfWeek } from "./month-grid";
import type { FilterOp } from "./filter-operators";

export interface FilterContext {
  today: string;
  weekStart: number;
}

export function dateTest(op: FilterOp, wanted: string, { today, weekStart }: FilterContext): ((date: string) => boolean) | null {
  const weekFirst = startOfWeek(today, weekStart);
  const weekLast = addDays(weekFirst, 6);
  const weekAhead = addDays(today, 7);
  const tests: Partial<Record<FilterOp, (date: string) => boolean>> = {
    is: (date) => date === wanted,
    before: (date) => date < wanted,
    after: (date) => date > wanted,
    today: (date) => date === today,
    this_week: (date) => date >= weekFirst && date <= weekLast,
    this_month: (date) => date.slice(0, 7) === today.slice(0, 7),
    past: (date) => date < today,
    next_7_days: (date) => date > today && date <= weekAhead,
  };
  return tests[op] ?? null;
}
