import type { DatabaseRow } from "../../../lib/types";
import type { Column, ColumnKind } from "./field-ref";
import { isEmptyValue, readValue } from "./read-value";

export type CalculationKind = "count" | "filled" | "empty" | "percent_filled" | "sum" | "average" | "min" | "max";

const ANY_KIND: CalculationKind[] = ["count", "filled", "empty", "percent_filled"];
const NUMBER_ONLY: CalculationKind[] = ["sum", "average", "min", "max"];

export function calculationsFor(kind: ColumnKind): CalculationKind[] {
  return kind === "number" ? [...ANY_KIND, ...NUMBER_ONLY] : ANY_KIND;
}

const trimFloat = (number: number) => Number(number.toFixed(10));

export function calculate(kind: CalculationKind, rows: DatabaseRow[], column: Column): number | null {
  if (kind === "count") return rows.length;
  const values = rows.map((row) => readValue(row, column));
  const filled = values.filter((value) => !isEmptyValue(value)).length;
  if (kind === "filled") return filled;
  if (kind === "empty") return rows.length - filled;
  if (kind === "percent_filled") return rows.length ? Math.round((filled / rows.length) * 100) : null;

  const numbers = values.flatMap((value) => (value.kind === "number" && value.number !== null ? [value.number] : []));
  if (numbers.length === 0) return null;
  if (kind === "min") return numbers.reduce((low, number) => Math.min(low, number));
  if (kind === "max") return numbers.reduce((high, number) => Math.max(high, number));
  const sum = numbers.reduce((total, number) => total + number, 0);
  return trimFloat(kind === "sum" ? sum : sum / numbers.length);
}
