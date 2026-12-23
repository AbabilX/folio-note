import type { CalculationKind } from "../../model/calculations";

export const CALCULATION_LABELS: Record<CalculationKind, string> = {
  count: "Count",
  filled: "Filled",
  empty: "Empty",
  percent_filled: "Percent filled",
  sum: "Sum",
  average: "Average",
  min: "Lowest",
  max: "Highest",
};

export function calculationText(kind: CalculationKind, result: number | null): string {
  if (result === null) return "–";
  if (kind === "percent_filled") return `${result}%`;
  return String(kind === "average" ? Number(result.toFixed(2)) : result);
}
