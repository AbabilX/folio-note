import type { TreeNode } from "../../../lib/types";

export function fromLabel(node: TreeNode, known: TreeNode[]): string {
  const titles: string[] = [];
  let parentId = node.parent_id;
  while (parentId !== null) {
    const parent = known.find((item) => item.id === parentId);
    if (!parent) break;
    titles.unshift(parent.title || "Untitled");
    parentId = parent.parent_id;
  }
  return titles.length === 0 ? "Top level" : titles.join(" / ");
}
