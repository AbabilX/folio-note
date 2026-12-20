import type { TurnChangeItem, UndoStep } from "../model/changes-model";

export type ReviewedMap = Record<string, number[]>;

export function pendingItems(items: TurnChangeItem[], reviewed: number[]): TurnChangeItem[] {
  return items.filter((item) => !reviewed.includes(item.nodeId));
}

export function stepsWithout(steps: UndoStep[], handledPages: number[]): UndoStep[] {
  return steps.filter((step) => !(step.action === "edited" && handledPages.includes(step.nodeId)));
}

export function addReviewed(map: ReviewedMap, replyId: string, nodeIds: number[], limit: number): ReviewedMap {
  const merged = [...new Set([...(map[replyId] ?? []), ...nodeIds])];
  const rest = Object.entries(map).filter(([key]) => key !== replyId);
  const kept = rest.slice(Math.max(0, rest.length - (limit - 1)));
  return { ...Object.fromEntries(kept), [replyId]: merged };
}

export function wasReverted(map: ReviewedMap, replyId: string, nodeId: number): boolean {
  return (map[replyId] ?? []).includes(nodeId);
}

export function cleanReviewed(value: unknown): ReviewedMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: ReviewedMap = {};
  for (const [replyId, ids] of Object.entries(value as Record<string, unknown>)) {
    if (Array.isArray(ids)) result[replyId] = ids.filter((id): id is number => typeof id === "number");
  }
  return result;
}
