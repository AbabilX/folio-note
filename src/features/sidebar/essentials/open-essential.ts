import type { TreeNode } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { openNode } from "../../quick-switcher/open-node";

async function showSpaceOf(node: TreeNode) {
  const spaces = useSpacesStore.getState();
  if (spaces.activeSpaceId === node.space_id) return;
  spaces.switchTo(node.space_id);
  await useTreeStore.getState().load(node.space_id);
}

function needsItsSpace(node: TreeNode, beside: boolean): boolean {
  return node.kind === "folder" || (node.kind === "page" && !beside);
}

export async function openEssential(node: TreeNode, beside: boolean) {
  try {
    if (needsItsSpace(node, beside)) await showSpaceOf(node);
    const current = useTreeStore.getState().nodes.find((item) => item.id === node.id) ?? node;
    openNode(current, beside);
    if (node.kind === "folder") useTreeStore.getState().setTarget(node.id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
