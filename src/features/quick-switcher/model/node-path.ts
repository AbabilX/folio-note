import type { TreeNode } from "../../../lib/types";

export function nodePath(nodes: TreeNode[], node: TreeNode): string {
  const parents: string[] = [];
  let parentId = node.parent_id;
  while (parentId !== null && parents.length < 20) {
    const parent = nodes.find((item) => item.id === parentId);
    if (!parent) break;
    parents.unshift(parent.title || "Untitled");
    parentId = parent.parent_id;
  }
  return parents.join(" / ");
}
