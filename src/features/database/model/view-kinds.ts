import type { ViewKind } from "../../../lib/types";
import { orderedColumns } from "./column-visibility";
import type { Column, FieldRef } from "./field-ref";
import { textKey } from "./text-key";
import { parseViewConfig, type ViewConfig } from "./view-config";

export const NAME_LIMIT = 60;

export const VIEW_KINDS: { kind: ViewKind; label: string }[] = [
  { kind: "table", label: "Table" },
  { kind: "board", label: "Board" },
  { kind: "calendar", label: "Calendar" },
  { kind: "gallery", label: "Gallery" },
  { kind: "list", label: "List" },
];

const SHOWN_FIRST: Record<Exclude<ViewKind, "table">, FieldRef[]> = {
  board: ["title", "date", "tags"],
  calendar: ["title", "status"],
  gallery: ["title", "status", "tags"],
  list: ["title", "status", "date"],
};

export function startingConfig(kind: ViewKind, columns: Column[]): ViewConfig {
  const start = kind === "table" ? { hidden: ["url", "edited"] } : { order: SHOWN_FIRST[kind], group: "status", dateField: "date" };
  return parseViewConfig(JSON.stringify(start), columns, kind);
}

export function configForKind(config: ViewConfig, columns: Column[]): ViewConfig {
  return { ...config, order: orderedColumns(columns, config).map((column) => column.ref) };
}

export function uniqueName(wanted: string, taken: string[], limit: number): string {
  const used = new Set(taken.map(textKey));
  if (!used.has(textKey(wanted))) return wanted;
  for (let number = 2; ; number += 1) {
    const ending = ` ${number}`;
    const name = [...wanted].slice(0, limit - ending.length).join("") + ending;
    if (!used.has(textKey(name))) return name;
  }
}
