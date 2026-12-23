import { statusLabel } from "../../../editor/page-properties/status-options";
import type { PageStatus } from "../../../../lib/types";
import { findColumn, type Column } from "../../model/field-ref";
import { needsValue, operatorsFor, type FilterOp } from "../../model/filter-operators";
import type { Filter } from "../../model/view-config";

const NO_VALUE_YET = "…";

function valueLabel({ kind, options }: Column, value: string): string {
  if (kind === "checkbox") return value === "1" ? "checked" : "unchecked";
  if (kind === "status") return statusLabel(value as PageStatus);
  if (kind === "select" || kind === "multi_select") return options.find((option) => String(option.id) === value)?.name ?? "";
  return value;
}

export function describeFilter({ field, op, value }: Filter, columns: Column[]): string {
  const column = findColumn(columns, field);
  if (!column) return "";
  const label = operatorsFor(column.kind).find((operator) => operator.op === op)?.label ?? "";
  const words = `${column.label} ${label.toLowerCase()}`;
  return needsValue(op) ? `${words} ${valueLabel(column, value) || NO_VALUE_YET}` : words;
}

function firstChoice({ kind, options }: Column): Pick<Filter, "op" | "value"> {
  if (kind === "date" || kind === "edited") return { op: "today", value: "" };
  const { op } = operatorsFor(kind)[0];
  if (kind === "checkbox") return { op, value: "1" };
  if (kind === "status") return { op, value: "todo" };
  return { op, value: options.length > 0 ? String(options[0].id) : "" };
}

export function newFilter(filters: Filter[], column: Column): Filter {
  const id = Math.max(0, ...filters.map((filter) => filter.id)) + 1;
  return { id, field: column.ref, ...firstChoice(column) };
}

export function changeFilterField(filter: Filter, column: Column): Filter {
  return { id: filter.id, field: column.ref, ...firstChoice(column) };
}

export function changeFilterOp(filter: Filter, op: FilterOp): Filter {
  return { ...filter, op, value: needsValue(op) ? filter.value : "" };
}
