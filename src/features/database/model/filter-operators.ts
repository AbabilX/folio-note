import type { ColumnKind } from "./field-ref";

export type FilterOp =
  | "contains" | "not_contains" | "is" | "is_not" | "starts_with" | "empty" | "not_empty"
  | "eq" | "ne" | "lt" | "gt" | "le" | "ge"
  | "before" | "after" | "today" | "this_week" | "this_month" | "past" | "next_7_days";

export interface Operator {
  op: FilterOp;
  label: string;
}

const LABELS: Record<FilterOp, string> = {
  contains: "Contains",
  not_contains: "Does not contain",
  is: "Is",
  is_not: "Is not",
  starts_with: "Starts with",
  empty: "Is empty",
  not_empty: "Is not empty",
  eq: "=",
  ne: "≠",
  lt: "<",
  gt: ">",
  le: "≤",
  ge: "≥",
  before: "Is before",
  after: "Is after",
  today: "Is today",
  this_week: "Is this week",
  this_month: "Is this month",
  past: "Is in the past",
  next_7_days: "Is in the next 7 days",
};

const TEXT: FilterOp[] = ["contains", "not_contains", "is", "is_not", "starts_with", "empty", "not_empty"];
const NUMBER: FilterOp[] = ["eq", "ne", "lt", "gt", "le", "ge", "empty"];
const CHOICE: FilterOp[] = ["is", "is_not", "empty"];
const MANY: FilterOp[] = ["contains", "not_contains", "empty"];
const DATE: FilterOp[] = ["is", "before", "after", "today", "this_week", "this_month", "past", "next_7_days", "empty"];

const BY_KIND: Record<ColumnKind, FilterOp[]> = {
  title: TEXT,
  text: TEXT,
  url: TEXT,
  number: NUMBER,
  select: CHOICE,
  status: CHOICE,
  multi_select: MANY,
  tags: MANY,
  date: DATE,
  edited: DATE,
  checkbox: ["is"],
};

const NO_VALUE: FilterOp[] = ["empty", "not_empty", "today", "this_week", "this_month", "past", "next_7_days"];

export function operatorsFor(kind: ColumnKind): Operator[] {
  return BY_KIND[kind].map((op) => ({ op, label: LABELS[op] }));
}

export function needsValue(op: FilterOp): boolean {
  return !NO_VALUE.includes(op);
}
