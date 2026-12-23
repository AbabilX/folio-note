import type { DatabaseRow, FieldOption, PageStatus } from "../../../lib/types";
import { isCalendarDate } from "../../editor/page-properties/date-value";
import type { Column } from "./field-ref";

export type FieldValue =
  | { kind: "text"; text: string }
  | { kind: "number"; number: number | null }
  | { kind: "date"; date: string | null }
  | { kind: "checkbox"; checked: boolean }
  | { kind: "select"; option: FieldOption | null }
  | { kind: "multi_select"; options: FieldOption[] }
  | { kind: "status"; status: PageStatus }
  | { kind: "tags"; tags: string[] };

const PLAIN_NUMBER = /^-?\d+(\.\d+)?$/;

export function toNumber(text: string): number | null {
  return PLAIN_NUMBER.test(text.trim()) ? Number(text) : null;
}

function localDay(millis: number): string {
  const day = new Date(millis);
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

function optionIds(stored: string): unknown[] {
  try {
    const found: unknown = JSON.parse(stored);
    return Array.isArray(found) ? found : [];
  } catch {
    return [];
  }
}

function pickOptions(column: Column, stored: string): FieldOption[] {
  if (!stored) return [];
  const picked = optionIds(stored).map((id) => column.options.find((option) => option.id === id));
  return [...new Set(picked)].filter((option): option is FieldOption => option !== undefined);
}

export function readValue(row: DatabaseRow, column: Column): FieldValue {
  const stored = column.fieldId === null ? "" : (row.values[column.fieldId] ?? "");
  const date = (value: string | null): FieldValue => ({ kind: "date", date: value && isCalendarDate(value) ? value : null });

  switch (column.kind) {
    case "title":
      return { kind: "text", text: row.node.title };
    case "status":
      return { kind: "status", status: row.status };
    case "tags":
      return { kind: "tags", tags: row.tags };
    case "edited":
      return date(localDay(row.node.updated_at));
    case "date":
      return date(column.fieldId === null ? row.date : stored);
    case "url":
      return { kind: "text", text: column.fieldId === null ? (row.url ?? "") : stored };
    case "text":
      return { kind: "text", text: stored };
    case "number":
      return { kind: "number", number: toNumber(stored) };
    case "checkbox":
      return { kind: "checkbox", checked: stored === "1" };
    case "select":
      return { kind: "select", option: column.options.find((option) => String(option.id) === stored) ?? null };
    case "multi_select":
      return { kind: "multi_select", options: pickOptions(column, stored) };
  }
}

export function isEmptyValue(value: FieldValue): boolean {
  switch (value.kind) {
    case "text":
      return value.text === "";
    case "number":
      return value.number === null;
    case "date":
      return value.date === null;
    case "checkbox":
      return !value.checked;
    case "select":
      return value.option === null;
    case "multi_select":
      return value.options.length === 0;
    case "status":
      return value.status === "";
    case "tags":
      return value.tags.length === 0;
  }
}
