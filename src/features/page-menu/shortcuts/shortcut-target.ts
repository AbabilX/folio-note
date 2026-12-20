import type { TreeNode } from "../../../lib/types";
import type { MenuAction } from "../model/menu-items";

interface TreePicks {
  selectedId: number | null;
  targetId: number | null;
}

export function shortcutTarget(nodes: TreeNode[], picks: TreePicks, action: MenuAction): TreeNode | undefined {
  const wantedId = action === "rename" ? (picks.targetId ?? picks.selectedId) : picks.selectedId;
  return nodes.find((item) => item.id === wantedId);
}
