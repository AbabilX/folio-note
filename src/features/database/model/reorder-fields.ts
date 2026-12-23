import { reorder } from "../../sidebar/essentials/drag/sort-math";
import { orderedColumns } from "./column-visibility";
import type { Column } from "./field-ref";
import type { ViewConfig } from "./view-config";

export function titleFirst(columns: Column[]): Column[] {
  return [...columns.filter((column) => column.ref === "title"), ...columns.filter((column) => column.ref !== "title")];
}

export function reorderFields(config: ViewConfig, columns: Column[], from: number, to: number): ViewConfig {
  if (from === 0) return config;
  const refs = titleFirst(orderedColumns(columns, config)).map((column) => column.ref);
  return { ...config, order: reorder(refs, from, Math.max(1, to)) };
}
