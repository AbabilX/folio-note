import { notes } from "../../../lib/api-notes";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import type { MenuAction } from "../model/menu-items";
import { parseLayout, serializeLayout, type PageLayout } from "../model/page-layout";

async function saveNode(request: Promise<TreeNode>) {
  try {
    useTreeStore.getState().replace(await request);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}

export function changedLayout(layout: PageLayout, action: MenuAction): PageLayout {
  if (action === "font-default") return { ...layout, font: "default" };
  if (action === "font-serif") return { ...layout, font: "serif" };
  if (action === "font-mono") return { ...layout, font: "mono" };
  if (action === "small-text") return { ...layout, small: !layout.small };
  if (action === "full-width") return { ...layout, full: !layout.full };
  return layout;
}

export function changeLayout(node: TreeNode, action: MenuAction) {
  const layout = changedLayout(parseLayout(node.layout), action);
  return saveNode(notes.setLayout(node.id, serializeLayout(layout)));
}

export function toggleLock(node: TreeNode) {
  return saveNode(notes.setLocked(node.id, !node.locked));
}
