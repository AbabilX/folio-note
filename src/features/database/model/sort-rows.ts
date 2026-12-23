import type { DatabaseRow } from "../../../lib/types";
import { findColumn, type Column } from "./field-ref";
import { isEmptyValue, readValue, type FieldValue } from "./read-value";
import type { Sort } from "./view-config";

type SortKey = string | number | null;

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
const STATUS_RANK = { "": 0, todo: 1, doing: 2, done: 3 };

function sortKey(value: FieldValue, column: Column): SortKey {
  if (value.kind === "checkbox") return value.checked ? 1 : 0;
  if (isEmptyValue(value)) return null;
  const optionIndex = (id: number) => column.options.findIndex((option) => option.id === id);
  switch (value.kind) {
    case "text":
      return value.text;
    case "number":
      return value.number;
    case "date":
      return value.date;
    case "status":
      return STATUS_RANK[value.status];
    case "select":
      return value.option && optionIndex(value.option.id);
    case "multi_select":
      return value.options.map((option) => String(optionIndex(option.id)).padStart(3, "0")).join(" ");
    case "tags":
      return value.tags.join(", ");
  }
}

function compareKeys(left: SortKey, right: SortKey, sign: number): number {
  if (left === right) return 0;
  if (left === null) return 1;
  if (right === null) return -1;
  if (typeof left === "number" && typeof right === "number") return (left - right) * sign;
  return collator.compare(String(left), String(right)) * sign;
}

export function sortRows(rows: DatabaseRow[], sorts: Sort[], columns: Column[]): DatabaseRow[] {
  const active = sorts.flatMap(({ field, direction }) => {
    const column = findColumn(columns, field);
    return column ? [{ column, sign: direction === "asc" ? 1 : -1 }] : [];
  });
  if (active.length === 0) return rows;
  const keyed = rows.map((row) => ({ row, keys: active.map(({ column }) => sortKey(readValue(row, column), column)) }));
  keyed.sort((left, right) => {
    for (let index = 0; index < active.length; index += 1) {
      const order = compareKeys(left.keys[index], right.keys[index], active[index].sign);
      if (order !== 0) return order;
    }
    return 0;
  });
  return keyed.map((item) => item.row);
}
