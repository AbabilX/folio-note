import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";

export function pageWindowUrl(node: TreeNode): string {
  return `index.html?page=${node.id}&space=${node.space_id}`;
}

export function openPageWindow(node: TreeNode) {
  const window = new WebviewWindow(`page-${node.id}-${Date.now()}`, {
    url: pageWindowUrl(node),
    title: node.title || "Untitled",
    width: 960,
    height: 760,
    minWidth: 560,
    minHeight: 420,
    titleBarStyle: "overlay",
    hiddenTitle: true,
    dragDropEnabled: false,
  });
  window.once("tauri://error", (event) => {
    useToastStore.getState().show(`Could not open a new window: ${String(event.payload)}`);
  });
}
