import type { TreeNode } from "../../../lib/types";

function isUnderPin(node: TreeNode, byId: Map<number, TreeNode>, pinned: Set<number>): boolean {
  const seen = new Set<number>();
  let current: TreeNode | undefined = node;
  while (current && !seen.has(current.id)) {
    if (pinned.has(current.id)) return true;
    seen.add(current.id);
    current = current.parent_id === null ? undefined : byId.get(current.parent_id);
  }
  return false;
}

export function visibleTreeNodes(nodes: TreeNode[], pinnedIds: number[]): TreeNode[] {
  if (pinnedIds.length === 0) return nodes;
  const pinned = new Set(pinnedIds);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return nodes.filter((node) => !isUnderPin(node, byId, pinned));
}
