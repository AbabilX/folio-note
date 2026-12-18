import type { TreeNode } from "../../../lib/types";

export function filterTrash(items: TreeNode[], query: string): TreeNode[] {
  const wanted = query.trim().toLowerCase();
  return items
    .filter((item) => !wanted || (item.title || "Untitled").toLowerCase().includes(wanted))
    .sort((first, second) => (second.trashed_at ?? 0) - (first.trashed_at ?? 0));
}
