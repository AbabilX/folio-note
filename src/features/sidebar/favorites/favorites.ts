import type { TreeNode } from "../../../lib/types";

export function favoritesOf(nodes: TreeNode[]): TreeNode[] {
  return nodes
    .filter((node) => node.favorite_at !== null)
    .sort((a, b) => (a.favorite_at ?? 0) - (b.favorite_at ?? 0));
}
