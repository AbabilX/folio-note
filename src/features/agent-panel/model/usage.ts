import type { Usage } from "./agent-types";

function compactCount(value: number): string {
  if (value >= 1_000_000) return `${Number((value / 1_000_000).toFixed(1))}M`;
  if (value >= 1_000) return `${Number((value / 1_000).toFixed(1))}k`;
  return String(value);
}

function formatCost(cost: number): string {
  if (cost >= 0.1) return `$${cost.toFixed(2)}`;
  return `$${Number(cost.toFixed(3))}`;
}

export function usageLabel(usage: Usage | undefined): string {
  if (!usage) return "";
  const parts: string[] = [];
  if (typeof usage.input_tokens === "number") parts.push(`${compactCount(usage.input_tokens)} in`);
  if (typeof usage.output_tokens === "number") parts.push(`${compactCount(usage.output_tokens)} out`);
  if (typeof usage.context_used === "number") {
    if (typeof usage.context_size === "number" && usage.context_size > 0) {
      parts.push(`${compactCount(usage.context_used)} / ${compactCount(usage.context_size)} context`);
    } else if (parts.length === 0) {
      parts.push(`${compactCount(usage.context_used)} context`);
    }
  }
  if (typeof usage.cost_usd === "number" && usage.cost_usd > 0) parts.push(formatCost(usage.cost_usd));
  return parts.join(" · ");
}
