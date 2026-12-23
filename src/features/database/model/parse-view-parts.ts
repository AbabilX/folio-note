import { calculationsFor, type CalculationKind } from "./calculations";
import { findColumn, type Column, type ColumnKind, type FieldRef } from "./field-ref";
import { operatorsFor } from "./filter-operators";
import type { Filter, Sort } from "./view-config";

const MIN_WIDTH = 40;
const MAX_WIDTH = 1200;
const MAX_GROUP_KEYS = 200;

export type Unknown = Record<string, unknown>;

export function asObject(value: unknown): Unknown {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? (value as Unknown) : {};
}

const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

export function refOfKind(value: unknown, columns: Column[], kinds?: ColumnKind[]): FieldRef | null {
  const column = typeof value === "string" ? findColumn(columns, value) : undefined;
  return column && (!kinds || kinds.includes(column.kind)) ? column.ref : null;
}

export function parseRefs(value: unknown, columns: Column[]): FieldRef[] {
  const refs = asList(value).flatMap((item) => refOfKind(item, columns) ?? []);
  return [...new Set(refs)];
}

export function parseFilters(value: unknown, columns: Column[]): Filter[] {
  const seen = new Set<number>();
  return asList(value).flatMap((item) => {
    const { id, field, op, value: wanted } = asObject(item);
    const column = typeof field === "string" ? findColumn(columns, field) : undefined;
    const operator = column && operatorsFor(column.kind).find((one) => one.op === op);
    if (!column || !operator || typeof wanted !== "string" || !Number.isInteger(id) || seen.has(id as number)) return [];
    seen.add(id as number);
    return [{ id: id as number, field: column.ref, op: operator.op, value: wanted }];
  });
}

export function parseSorts(value: unknown, columns: Column[]): Sort[] {
  const seen = new Set<FieldRef>();
  return asList(value).flatMap((item) => {
    const { field, direction } = asObject(item);
    const ref = refOfKind(field, columns);
    if (!ref || seen.has(ref) || (direction !== "asc" && direction !== "desc")) return [];
    seen.add(ref);
    return [{ field: ref, direction }];
  });
}

export function parseWidths(value: unknown, columns: Column[]): Partial<Record<FieldRef, number>> {
  const widths: Partial<Record<FieldRef, number>> = {};
  for (const [key, width] of Object.entries(asObject(value))) {
    const ref = refOfKind(key, columns);
    if (ref && typeof width === "number" && width > 0) widths[ref] = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, width));
  }
  return widths;
}

export function parseCalculations(value: unknown, columns: Column[]): Partial<Record<FieldRef, CalculationKind>> {
  const calculations: Partial<Record<FieldRef, CalculationKind>> = {};
  for (const [key, wanted] of Object.entries(asObject(value))) {
    const column = findColumn(columns, key);
    const kind = column && calculationsFor(column.kind).find((one) => one === wanted);
    if (column && kind) calculations[column.ref] = kind;
  }
  return calculations;
}

export function parseGroupKeys(found: Unknown): { hiddenGroups?: string[]; foldedGroups?: string[] } {
  const keys: { hiddenGroups?: string[]; foldedGroups?: string[] } = {};
  for (const name of ["hiddenGroups", "foldedGroups"] as const) {
    const texts = asList(found[name]).filter((item): item is string => typeof item === "string");
    if (texts.length) keys[name] = [...new Set(texts)].slice(0, MAX_GROUP_KEYS);
  }
  return keys;
}
