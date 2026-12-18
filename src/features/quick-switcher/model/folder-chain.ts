import type { TreeNode } from "../../../lib/types";

export function folderChain(nodes: TreeNode[], folder: TreeNode): number[] {
  const ids = [folder.id];
  let parentId = folder.parent_id;
  while (parentId !== null && ids.length < 20) {
    ids.push(parentId);
    parentId = nodes.find((item) => item.id === parentId)?.parent_id ?? null;
  }
  return ids;
}
