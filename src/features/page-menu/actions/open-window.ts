import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";

export function pageWindowUrl(node: TreeNode): string {
  return `index.html?page=${node.id}&space=${node.space_id}`;
}

/** Without this Windows can put the lower part of the window behind the taskbar on small or scaled screens. */
const KEEP_ABOVE_TASKBAR = { center: true, preventOverflow: true };

export function pageWindowOptions(node: TreeNode, isMac: boolean) {
  return {
    url: pageWindowUrl(node),
    title: node.title || "Untitled",
    width: 960,
    height: 760,
    minWidth: 560,
    minHeight: 420,
    titleBarStyle: "overlay" as const,
    hiddenTitle: true,
    dragDropEnabled: false,
    ...(isMac ? {} : KEEP_ABOVE_TASKBAR),
  };
}

export function openPageWindow(node: TreeNode) {
  const window = new WebviewWindow(`page-${node.id}-${Date.now()}`, pageWindowOptions(node, IS_MAC));
  window.once("tauri://error", (event) => {
    useToastStore.getState().show(`Could not open a new window: ${String(event.payload)}`);
  });
}
