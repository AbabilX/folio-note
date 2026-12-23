import type { ViewKind } from "../../../lib/types";
import type { CalculationKind } from "./calculations";
import type { Column, FieldRef } from "./field-ref";
import type { FilterOp } from "./filter-operators";
import { asObject, parseCalculations, parseFilters, parseGroupKeys, parseRefs, parseSorts, parseWidths, refOfKind, type Unknown } from "./parse-view-parts";

export interface Filter {
  id: number;
  field: FieldRef;
  op: FilterOp;
  value: string;
}

export interface Sort {
  field: FieldRef;
  direction: "asc" | "desc";
}

export type CardSize = "small" | "medium" | "large";

export interface ViewConfig {
  group: FieldRef | null;
  dateField: FieldRef | null;
  filters: Filter[];
  match: "all" | "any";
  sorts: Sort[];
  hidden: FieldRef[];
  order: FieldRef[];
  widths: Partial<Record<FieldRef, number>>;
  calculations: Partial<Record<FieldRef, CalculationKind>>;
  cardSize: CardSize;
  wrap: boolean;
  hiddenGroups?: string[];
  foldedGroups?: string[];
}

function readJson(text: string): Unknown {
  try {
    return asObject(JSON.parse(text));
  } catch {
    return {};
  }
}

export function parseViewConfig(text: string, columns: Column[], viewKind: ViewKind): ViewConfig {
  const found = readJson(text);
  const order = parseRefs(found.order, columns);
  const saved = parseRefs(found.hidden, columns);
  const newOnCards = viewKind === "table" ? [] : columns.map((column) => column.ref).filter((ref) => !order.includes(ref));
  return {
    group: refOfKind(found.group, columns, ["status", "select", "multi_select", "checkbox"]),
    dateField: refOfKind(found.dateField, columns, ["date", "edited"]),
    filters: parseFilters(found.filters, columns),
    match: found.match === "any" ? "any" : "all",
    sorts: parseSorts(found.sorts, columns),
    hidden: [...new Set([...saved, ...newOnCards])].filter((ref) => ref !== "title"),
    order,
    widths: parseWidths(found.widths, columns),
    calculations: parseCalculations(found.calculations, columns),
    cardSize: found.cardSize === "small" || found.cardSize === "large" ? found.cardSize : "medium",
    wrap: found.wrap === true,
    ...parseGroupKeys(found),
  };
}

export function serialiseViewConfig(config: ViewConfig): string {
  return JSON.stringify(config);
}
