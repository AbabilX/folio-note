import type { TreeNode } from "../../../../lib/types";

export function childrenOf(nodes: TreeNode[], folderId: number): TreeNode[] {
  return nodes
    .filter((node) => node.parent_id === folderId && node.trashed_at === null)
    .sort((a, b) => a.position - b.position);
}
