import type { TreeNode } from "../../../lib/types";

export interface TreeItem {
  node: TreeNode;
  children: TreeItem[];
}

export function buildTree(nodes: TreeNode[]): TreeItem[] {
  const items = new Map<number, TreeItem>();
  for (const node of nodes) items.set(node.id, { node, children: [] });

  const roots: TreeItem[] = [];
  for (const item of items.values()) {
    const parent = item.node.parent_id === null ? undefined : items.get(item.node.parent_id);
    if (parent) parent.children.push(item);
    else roots.push(item);
  }

  sortByPosition(roots);
  return roots;
}

function sortByPosition(items: TreeItem[]) {
  items.sort((a, b) => a.node.position - b.node.position);
  for (const item of items) sortByPosition(item.children);
}
