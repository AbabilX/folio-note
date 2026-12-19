import type { TreeNode } from "../../../lib/types";
import type { ProjectColor, ProjectEntry } from "./projects-store";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;
const MONTH_MS = 30 * DAY_MS;
const YEAR_MS = 365 * DAY_MS;

export interface ProjectItem {
  node: TreeNode;
  color: ProjectColor;
  addedAt: number;
  updatedAt: number;
  ageLabel: string;
}

/**
 * Formats a millisecond timestamp into a compact relative age ("now", "4h", "3d", "2mo").
 */
export function formatRelativeAge(updatedAtMs: number, nowMs: number): string {
  if (!Number.isFinite(updatedAtMs) || updatedAtMs <= 0) return "";
  const elapsed = nowMs - updatedAtMs;
  if (elapsed < MINUTE_MS) return "now";
  if (elapsed < HOUR_MS) return `${Math.floor(elapsed / MINUTE_MS)}m`;
  if (elapsed < DAY_MS) return `${Math.floor(elapsed / HOUR_MS)}h`;
  if (elapsed < MONTH_MS) return `${Math.floor(elapsed / DAY_MS)}d`;
  if (elapsed < YEAR_MS) return `${Math.floor(elapsed / MONTH_MS)}mo`;
  return `${Math.floor(elapsed / YEAR_MS)}y`;
}

/**
 * Computes the latest `updated_at` across each node and all of its descendants in O(N).
 */
export function subtreeUpdatedMap(nodes: TreeNode[]): Map<number, number> {
  const childrenByParent = new Map<number, number[]>();
  const ownUpdated = new Map<number, number>();

  for (const node of nodes) {
    ownUpdated.set(node.id, node.updated_at);
    if (node.parent_id !== null) {
      const list = childrenByParent.get(node.parent_id);
      if (list) list.push(node.id);
      else childrenByParent.set(node.parent_id, [node.id]);
    }
  }

  const memo = new Map<number, number>();
  const visiting = new Set<number>();

  function resolve(id: number): number {
    const cached = memo.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return ownUpdated.get(id) ?? 0;

    visiting.add(id);
    let latest = ownUpdated.get(id) ?? 0;
    const children = childrenByParent.get(id);
    if (children) {
      for (const childId of children) {
        const childLatest = resolve(childId);
        if (childLatest > latest) latest = childLatest;
      }
    }
    visiting.delete(id);
    memo.set(id, latest);
    return latest;
  }

  for (const node of nodes) resolve(node.id);
  return memo;
}

/**
 * Resolves flagged project entries against active (non-trashed) tree nodes.
 */
export function projectItemsOf(
  nodes: TreeNode[],
  entries: Record<number, ProjectEntry>,
  nowMs: number,
): ProjectItem[] {
  const updatedMap = subtreeUpdatedMap(nodes);
  const items: ProjectItem[] = [];

  for (const node of nodes) {
    if (node.trashed_at !== null) continue;
    if (node.kind === "file") continue;
    const entry = entries[node.id];
    if (!entry) continue;
    const updatedAt = updatedMap.get(node.id) ?? node.updated_at;
    items.push({
      node,
      color: entry.color,
      addedAt: entry.addedAt,
      updatedAt,
      ageLabel: formatRelativeAge(updatedAt, nowMs),
    });
  }

  return items.sort((a, b) => a.addedAt - b.addedAt || a.node.position - b.node.position);
}

/**
 * Finds the first descendant page inside a folder (in tree order), if any.
 */
export function firstPageInside(nodes: TreeNode[], folderId: number): TreeNode | null {
  const byParent = new Map<number, TreeNode[]>();
  for (const node of nodes) {
    if (node.parent_id === null || node.trashed_at !== null) continue;
    const list = byParent.get(node.parent_id);
    if (list) list.push(node);
    else byParent.set(node.parent_id, [node]);
  }
  for (const list of byParent.values()) list.sort((a, b) => a.position - b.position);

  const queue: number[] = [folderId];
  const seen = new Set<number>([folderId]);
  while (queue.length > 0) {
    const current = queue.shift()!;
    const children = byParent.get(current) ?? [];
    for (const child of children) {
      if (child.kind === "page") return child;
      if (child.kind === "folder" && !seen.has(child.id)) {
        seen.add(child.id);
        queue.push(child.id);
      }
    }
  }
  return null;
}
