import type { TreeNode } from "../../../lib/types";

export const MAX_DEPTH = 8;
const MAX_INDENT_LEVELS = 6;

export function depthOf(nodes: TreeNode[], id: number): number {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  let depth = 0;
  let current = byId.get(id);
  while (current && depth <= nodes.length) {
    depth += 1;
    current = current.parent_id === null ? undefined : byId.get(current.parent_id);
  }
  return depth;
}

export function subtreeHeight(nodes: TreeNode[], id: number): number {
  const children = nodes.filter((node) => node.parent_id === id);
  return 1 + Math.max(0, ...children.map((child) => subtreeHeight(nodes, child.id)));
}

export function fitsUnder(nodes: TreeNode[], parentId: number | null, movingId: number | null): boolean {
  const parentDepth = parentId === null ? 0 : depthOf(nodes, parentId);
  const height = movingId === null ? 1 : subtreeHeight(nodes, movingId);
  return parentDepth + height <= MAX_DEPTH;
}

export function indentDepth(depth: number): number {
  return Math.min(depth, MAX_INDENT_LEVELS - 1);
}

export function roomBelow(depth: number): boolean {
  return depth < MAX_DEPTH;
}
