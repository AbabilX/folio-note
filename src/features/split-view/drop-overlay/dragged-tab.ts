import type { TreeNode } from "../../../lib/types";
import type { PaneTab } from "../model/pane-tabs";

export function tabForNode(node: TreeNode | undefined): PaneTab | null {
  if (!node) return null;
  if (node.kind === "page") return { kind: "page", nodeId: node.id, title: node.title };
  if (node.kind === "file" && node.attachment_id) {
    return { kind: "file", attachmentId: node.attachment_id, title: node.title };
  }
  return null;
}
