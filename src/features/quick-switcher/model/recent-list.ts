import type { TreeNode } from "../../../lib/types";
import { nodePath } from "./node-path";
import type { SwitcherItem } from "./switcher-item";

export const RECENT_LIMIT = 8;

export function pushRecent(ids: number[], id: number): number[] {
  return [id, ...ids.filter((item) => item !== id)].slice(0, RECENT_LIMIT);
}

export function recentItems(nodes: TreeNode[], ids: number[]): SwitcherItem[] {
  const items: SwitcherItem[] = [];
  for (const id of ids) {
    const node = nodes.find((item) => item.id === id);
    if (node && node.trashed_at === null) items.push({ node, path: nodePath(nodes, node) });
  }
  return items;
}
