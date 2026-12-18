import type { TreeNode } from "../../../lib/types";

export function nodeIdForTabKey(nodes: TreeNode[], key: string): number | null {
  if (key.startsWith("page:")) return Number(key.slice(5));
  const attachmentId = key.slice(5);
  return nodes.find((node) => node.attachment_id === attachmentId)?.id ?? null;
}
