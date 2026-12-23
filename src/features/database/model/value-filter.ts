import { isCalendarDate } from "../../editor/page-properties/date-value";
import { dateTest, type FilterContext } from "./date-filter";
import type { Column } from "./field-ref";
import { needsValue, type FilterOp } from "./filter-operators";
import { toPlainNumber } from "./number-text";
import { isEmptyValue, type FieldValue } from "./read-value";
import { textKey } from "./text-key";

export type ValueCheck = (value: FieldValue) => boolean;

function textTest(op: FilterOp, wanted: string): ValueCheck {
  const needle = textKey(wanted);
  const compare: Partial<Record<FilterOp, (text: string) => boolean>> = {
    contains: (text) => text.includes(needle),
    not_contains: (text) => !text.includes(needle),
    is: (text) => text === needle,
    is_not: (text) => text !== needle,
    starts_with: (text) => text.startsWith(needle),
  };
  return (value) => value.kind === "text" && !!compare[op]?.(textKey(value.text));
}

function numberTest(op: FilterOp, wanted: number): ValueCheck {
  const compare: Partial<Record<FilterOp, (number: number) => boolean>> = {
    eq: (number) => number === wanted,
    ne: (number) => number !== wanted,
    lt: (number) => number < wanted,
    gt: (number) => number > wanted,
    le: (number) => number <= wanted,
    ge: (number) => number >= wanted,
  };
  return (value) => value.kind === "number" && (value.number === null ? op === "ne" : !!compare[op]?.(value.number));
}

function chosenKeys(value: FieldValue): string[] {
  if (value.kind === "status") return [value.status];
  if (value.kind === "select") return value.option ? [String(value.option.id)] : [];
  if (value.kind === "multi_select") return value.options.map((option) => String(option.id));
  if (value.kind === "tags") return value.tags.map(textKey);
  return [];
}

function isStaleOption(column: Column, wanted: string): boolean {
  const hasOptions = column.kind === "select" || column.kind === "multi_select";
  return hasOptions && !column.options.some((option) => String(option.id) === wanted);
}

export function valueFilter(column: Column, op: FilterOp, wanted: string, context: FilterContext): ValueCheck | null {
  if (needsValue(op) && wanted === "") return null;
  if (op === "empty") return isEmptyValue;
  if (op === "not_empty") return (value) => !isEmptyValue(value);

  switch (column.kind) {
    case "title":
    case "text":
    case "url":
      return textTest(op, wanted);
    case "number": {
      const number = toPlainNumber(wanted);
      return number ? numberTest(op, Number(number)) : null;
    }
    case "date":
    case "edited": {
      if (needsValue(op) && !isCalendarDate(wanted)) return null;
      const matches = dateTest(op, wanted, context);
      return matches && ((value) => value.kind === "date" && value.date !== null && matches(value.date));
    }
    case "checkbox":
      return (value) => value.kind === "checkbox" && value.checked === (wanted === "1");
    default: {
      if (isStaleOption(column, wanted)) return null;
      const key = column.kind === "tags" ? textKey(wanted) : wanted;
      const negated = op === "is_not" || op === "not_contains";
      return (value) => chosenKeys(value).includes(key) !== negated;
    }
  }
}
