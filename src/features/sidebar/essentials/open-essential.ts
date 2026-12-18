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

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export async function openEssential(node: TreeNode, beside: boolean) {
  try {
    if (node.kind === "page" && !beside) await showSpaceOf(node);
    const current = useTreeStore.getState().nodes.find((item) => item.id === node.id) ?? node;
    openNode(current, beside);
  } catch (error) {
    report(error);
  }
}

export async function prepareFolder(node: TreeNode): Promise<boolean> {
  try {
    await showSpaceOf(node);
    useTreeStore.getState().setTarget(node.id);
    return true;
  } catch (error) {
    report(error);
    return false;
  }
}
