import type { DatabaseRow } from "../../../lib/types";
import type { FilterContext } from "./date-filter";
import { findColumn, type Column } from "./field-ref";
import { readValue } from "./read-value";
import { valueFilter } from "./value-filter";
import type { ViewConfig } from "./view-config";

export type { FilterContext };

export function filterRows(rows: DatabaseRow[], config: Pick<ViewConfig, "filters" | "match">, columns: Column[], context: FilterContext): DatabaseRow[] {
  const checks = config.filters.flatMap(({ field, op, value }) => {
    const column = findColumn(columns, field);
    const matches = column && valueFilter(column, op, value, context);
    return column && matches ? [(row: DatabaseRow) => matches(readValue(row, column))] : [];
  });
  if (checks.length === 0) return rows;
  if (config.match === "any") return rows.filter((row) => checks.some((check) => check(row)));
  return rows.filter((row) => checks.every((check) => check(row)));
}
