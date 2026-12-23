import { findColumn, type Column, type FieldRef } from "./field-ref";
import type { ViewConfig } from "./view-config";

export function orderedColumns(columns: Column[], { order }: ViewConfig): Column[] {
  const placed = order.flatMap((ref) => findColumn(columns, ref) ?? []);
  const rest = columns.filter((column) => !order.includes(column.ref));
  const title = rest.filter((column) => column.ref === "title");
  return [...title, ...placed, ...rest.filter((column) => column.ref !== "title")];
}

export function shownColumns(columns: Column[], config: ViewConfig): Column[] {
  return orderedColumns(columns, config).filter((column) => !config.hidden.includes(column.ref));
}

export function setFieldShown(config: ViewConfig, columns: Column[], ref: FieldRef, shown: boolean): ViewConfig {
  if (ref === "title") return config;
  const others = config.hidden.filter((other) => other !== ref);
  const order = orderedColumns(columns, config).map((column) => column.ref);
  return { ...config, order, hidden: shown ? others : [...others, ref] };
}
