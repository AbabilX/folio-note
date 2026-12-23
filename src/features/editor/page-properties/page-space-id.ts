import type { TreeNode } from "../../../lib/types";

interface KnownTrees {
  spaceId: number | null;
  nodes: TreeNode[];
  nodesBySpace: Record<number, TreeNode[]>;
}

export function pageSpaceId({ spaceId, nodes, nodesBySpace }: KnownTrees, pageId: number): number | null {
  const isPage = (node: TreeNode) => node.id === pageId;
  const page = nodes.find(isPage) ?? Object.values(nodesBySpace).flat().find(isPage);
  return page?.space_id ?? spaceId;
}
