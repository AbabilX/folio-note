import type { DatabaseRow } from "../../../lib/types";
import { shownColumns } from "./column-visibility";
import type { Column } from "./field-ref";
import { filterRows, type FilterContext } from "./filter-rows";
import { searchRows } from "./search-rows";
import { sortRows } from "./sort-rows";
import type { ViewConfig } from "./view-config";

export function viewRows(rows: DatabaseRow[], config: ViewConfig, columns: Column[], context: FilterContext, query: string): DatabaseRow[] {
  const filtered = filterRows(rows, config, columns, context);
  return searchRows(sortRows(filtered, config.sorts, columns), shownColumns(columns, config), query);
}

export function knownTags(rows: DatabaseRow[]): string[] {
  return [...new Set(rows.flatMap((row) => row.tags))].sort((left, right) => left.localeCompare(right));
}
