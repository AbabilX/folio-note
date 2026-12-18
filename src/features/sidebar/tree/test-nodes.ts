import type { TreeNode } from "../../../lib/types";

export function makeNode(id: number, parent_id: number | null, position: number, extra: Partial<TreeNode> = {}): TreeNode {
  return {
    id, parent_id, position, space_id: 1, kind: "page", title: `Node ${id}`,
    icon: "", attachment_id: null, updated_at: 0, favorite_at: null, trashed_at: null, locked: false, layout: "", ...extra,
  };
}
