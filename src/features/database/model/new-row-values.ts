import { isCalendarDate } from "../../editor/page-properties/date-value";
import { toWebLink } from "../../editor/page-properties/link-value";
import type { FilterContext } from "./date-filter";
import { findColumn, type Column, type FieldRef } from "./field-ref";
import { toNumber } from "./read-value";
import type { Filter, ViewConfig } from "./view-config";

export type NewRowValues = Partial<Record<FieldRef, string>>;

export interface NewRowGroup {
  ref: FieldRef;
  key: string;
}

function addToList(stored: string | undefined, item: string | number): string {
  const list: (string | number)[] = stored ? JSON.parse(stored) : [];
  return JSON.stringify(list.includes(item) ? list : [...list, item]);
}

function wantedValue(column: Column, { op, value }: Filter, today: string, current?: string): string | undefined {
  const known = column.options.some((option) => String(option.id) === value);
  const isText = op === "is" || op === "contains";
  switch (column.kind) {
    case "title":
    case "text":
      return isText && value ? value : undefined;
    case "url":
      return isText ? (toWebLink(value) ?? undefined) : undefined;
    case "number":
      return op === "eq" && toNumber(value) !== null ? value : undefined;
    case "date":
      if (op === "today") return today;
      return op === "is" && isCalendarDate(value) ? value : undefined;
    case "checkbox":
      return op === "is" && value === "1" ? value : undefined;
    case "status":
      return op === "is" && value ? value : undefined;
    case "select":
      return op === "is" && known ? value : undefined;
    case "multi_select":
      return op === "contains" && known ? addToList(current, Number(value)) : undefined;
    case "tags":
      return op === "contains" && value ? addToList(current, value) : undefined;
    case "edited":
      return undefined;
  }
}

function fromGroup(values: NewRowValues, columns: Column[], { ref, key }: NewRowGroup) {
  const column = findColumn(columns, ref);
  if (!column) return;
  const current = values[column.ref];
  delete values[column.ref];
  if (!key) return;
  values[column.ref] = column.kind === "multi_select" ? addToList(current, Number(key)) : key;
}

export function newRowValues(
  config: Pick<ViewConfig, "filters" | "match">,
  columns: Column[],
  context: Pick<FilterContext, "today">,
  group?: NewRowGroup,
): NewRowValues {
  const values: NewRowValues = {};
  for (const filter of config.match === "all" ? config.filters : []) {
    const column = findColumn(columns, filter.field);
    const wanted = column && wantedValue(column, filter, context.today, values[column.ref]);
    if (column && wanted !== undefined) values[column.ref] = wanted;
  }
  if (group) fromGroup(values, columns, group);
  return values;
}
