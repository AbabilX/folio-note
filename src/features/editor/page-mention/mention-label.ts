import type { TreeNode } from "../../../lib/types";

export interface MentionLabel {
  title: string;
  icon: string;
  missing: boolean;
}

const DELETED: MentionLabel = { title: "Deleted page", icon: "", missing: true };

export function mentionLabel(nodes: TreeNode[], pageId: number): MentionLabel {
  const page = nodes.find((node) => node.id === pageId);
  if (!page || page.kind !== "page" || page.trashed_at !== null) return DELETED;
  return { title: page.title || "Untitled", icon: page.icon, missing: false };
}
