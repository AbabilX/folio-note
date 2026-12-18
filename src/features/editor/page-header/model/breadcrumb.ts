import type { TreeNode } from "../../../../lib/types";

export function pathTo(nodes: TreeNode[], id: number): TreeNode[] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const path: TreeNode[] = [];
  let current = byId.get(id);
  while (current && path.length <= nodes.length) {
    path.unshift(current);
    current = current.parent_id === null ? undefined : byId.get(current.parent_id);
  }
  return path;
}

export function collapseCrumbs<T>(items: T[], max: number): (T | null)[] {
  if (items.length <= max) return items;
  return [items[0], null, ...items.slice(items.length - (max - 2))];
}
