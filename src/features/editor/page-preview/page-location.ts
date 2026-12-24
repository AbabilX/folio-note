import type { Space, TreeNode } from "../../../lib/types";
import { nodePath } from "../../quick-switcher/model/node-path";

export function findPageNode(nodes: TreeNode[], nodesBySpace: Record<number, TreeNode[]>, pageId: number) {
  for (const siblings of [nodes, ...Object.values(nodesBySpace)]) {
    const node = siblings.find((item) => item.id === pageId);
    if (node) return { node, siblings };
  }
  return null;
}

export function pageLocation(nodes: TreeNode[], spaces: Space[], node: TreeNode): string {
  const space = spaces.find((item) => item.id === node.space_id);
  return [space?.name, nodePath(nodes, node)].filter(Boolean).join(" / ");
}
