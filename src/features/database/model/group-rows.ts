import type { DatabaseRow, OptionColor } from "../../../lib/types";
import { STATUS_OPTIONS } from "../../editor/page-properties/status-options";
import { findColumn, type Column, type ColumnKind, type FieldRef } from "./field-ref";
import { readValue } from "./read-value";

export interface RowGroup {
  key: string;
  label: string;
  color?: OptionColor;
  rows: DatabaseRow[];
}

const GROUPABLE: ColumnKind[] = ["status", "select", "multi_select", "checkbox"];

export function boardGroupRef(columns: Column[], ref: string | null): FieldRef {
  const column = findColumn(columns, ref);
  return column && GROUPABLE.includes(column.kind) ? column.ref : "status";
}

function emptyGroups(column: Column): RowGroup[] {
  const none = { key: "", label: `No ${column.label}`, rows: [] };
  if (column.kind === "status") return [none, ...STATUS_OPTIONS.map(({ value, label }) => ({ key: value, label, rows: [] }))];
  if (column.kind === "checkbox") return [none, { key: "1", label: column.label, rows: [] }];
  return [none, ...column.options.map(({ id, name, color }) => ({ key: String(id), label: name, color, rows: [] }))];
}

function keysOf(row: DatabaseRow, column: Column): string[] {
  const value = readValue(row, column);
  if (value.kind === "status") return [value.status];
  if (value.kind === "checkbox") return [value.checked ? "1" : ""];
  if (value.kind === "select") return [value.option ? String(value.option.id) : ""];
  if (value.kind === "multi_select" && value.options.length) return value.options.map((option) => String(option.id));
  return [""];
}

export function groupRows(rows: DatabaseRow[], columns: Column[], ref: string | null): RowGroup[] {
  const column = findColumn(columns, boardGroupRef(columns, ref));
  if (!column) return [];
  const groups = emptyGroups(column);
  const byKey = new Map(groups.map((group) => [group.key, group]));
  for (const row of rows) {
    for (const key of keysOf(row, column)) (byKey.get(key) ?? groups[0]).rows.push(row);
  }
  return groups;
}

export function groupDropValue(row: DatabaseRow, column: Column, fromKey: string, toKey: string): string | null {
  if (column.kind !== "multi_select") return toKey || null;
  if (!toKey) return null;
  const kept = keysOf(row, column).filter((key) => key && key !== fromKey && key !== toKey);
  return JSON.stringify([...kept, toKey].map(Number));
}
