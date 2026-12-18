import type { TreeNode } from "../../../lib/types";
import { fitsUnder } from "../../sidebar/tree/depth-limit";

function startingParent(nodes: TreeNode[], pickedId: number | null): number | null {
  const picked = nodes.find((node) => node.id === pickedId);
  if (!picked) return null;
  return picked.kind === "folder" ? picked.id : picked.parent_id;
}

export function newItemParent(nodes: TreeNode[], pickedId: number | null): number | null {
  let parentId = startingParent(nodes, pickedId);
  while (parentId !== null && !fitsUnder(nodes, parentId, null)) {
    parentId = nodes.find((node) => node.id === parentId)?.parent_id ?? null;
  }
  return parentId;
}
