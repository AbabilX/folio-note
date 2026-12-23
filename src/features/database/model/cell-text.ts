import type { DatabaseRow } from "../../../lib/types";
import { isRealDate } from "../../../components/month-picker/model/calendar-date";
import { datesForWords } from "../../editor/date-chip/date-words";
import { toWebLink } from "../../editor/page-properties/link-value";
import { addTags } from "../../editor/page-properties/properties-model";
import { STATUS_OPTIONS, statusLabel } from "../../editor/page-properties/status-options";
import { cleanLine, cleanText } from "./clean-text";
import type { Column } from "./field-ref";
import { toPlainNumber } from "./number-text";
import { findOption } from "./option-edits";
import { readValue } from "./read-value";
import { textKey } from "./text-key";

const CHECKED_WORDS = ["yes", "true", "1", "x", "✓", "✔", "done", "checked", "হ্যাঁ"];
const UNCHECKED_WORDS = ["no", "false", "0", "unchecked", "না"];

export function cellText(row: DatabaseRow, column: Column): string {
  const value = readValue(row, column);
  switch (value.kind) {
    case "text":
      return value.text;
    case "number":
      return column.fieldId === null ? "" : (row.values[column.fieldId] ?? "");
    case "date":
      return value.date ?? "";
    case "checkbox":
      return value.checked ? "Yes" : "";
    case "select":
      return value.option?.name ?? "";
    case "multi_select":
      return value.options.map((option) => option.name).join(", ");
    case "status":
      return statusLabel(value.status);
    case "tags":
      return value.tags.join(", ");
  }
}

function parseDate(text: string, today: string): string | undefined {
  if (isRealDate(text)) return text;
  return datesForWords(text.replace(/,/g, " "), today)[0];
}

function parseOptions({ options }: Column, text: string): string | undefined {
  const names = findOption(options, text) ? [text] : text.split(/[,\n]/).filter((name) => name.trim());
  const found = names.map((name) => findOption(options, name)?.id);
  return found.includes(undefined) ? undefined : JSON.stringify([...new Set(found)]);
}

function parseCheckbox(text: string): string | null | undefined {
  const word = textKey(text);
  if (CHECKED_WORDS.map(textKey).includes(word)) return "1";
  return UNCHECKED_WORDS.map(textKey).includes(word) ? null : undefined;
}

export function parseCellText(column: Column, typed: string, today: string): string | null | undefined {
  if (column.kind === "edited") return undefined;
  const text = typed.trim();
  if (!text) return null;
  switch (column.kind) {
    case "title":
      return cleanLine(text);
    case "text":
      return cleanText(typed);
    case "number":
      return toPlainNumber(text);
    case "url":
      return toWebLink(text) ?? undefined;
    case "date":
      return parseDate(text, today);
    case "checkbox":
      return parseCheckbox(text);
    case "select": {
      const option = findOption(column.options, text);
      return option && String(option.id);
    }
    case "multi_select":
      return parseOptions(column, text);
    case "status":
      return STATUS_OPTIONS.find(({ value, label }) => [value, textKey(label)].includes(textKey(text)))?.value;
    case "tags":
      return JSON.stringify(addTags([], text) ?? []);
  }
}
