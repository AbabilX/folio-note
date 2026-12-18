import type { TreeNode } from "../../../lib/types";

export function node(id: number, parent_id: number | null, kind: TreeNode["kind"], title: string, extra: Partial<TreeNode> = {}): TreeNode {
  return { id, space_id: 1, parent_id, kind, title, icon: "", position: id, attachment_id: null, updated_at: 0, favorite_at: null, trashed_at: null, locked: false, layout: "", ...extra };
}
