import { loadAttachment } from "../../../lib/attachment-cache";
import type { TreeNode } from "../../../lib/types";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { usePanesStore } from "../../../stores/panes-store";
import { useToastStore } from "../../../stores/toast-store";
import { useViewerStore } from "../../../stores/viewer-store";

export function openBeside(node: TreeNode) {
  if (node.kind === "page") {
    usePanesStore.getState().openSide({ kind: "page", nodeId: node.id, title: node.title });
    return;
  }
  if (node.kind === "file" && node.attachment_id) useViewerStore.getState().openById(node.attachment_id);
}

export async function openFull(node: TreeNode) {
  if (!node.attachment_id) return;
  try {
    useViewerStore.getState().expand(await loadAttachment(node.attachment_id));
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}

export function sendToAgent(node: TreeNode) {
  useAgentContextStore.getState().attach({ id: node.id, title: node.title });
  const layout = useLayoutStore.getState();
  if (!layout.rightOpen) layout.toggle("right");
}
