import type { TextMatch, TreeNode } from "../../../lib/types";
import { nodePath } from "./node-path";
import type { SwitcherItem } from "./switcher-item";

export function bodyItems(matches: TextMatch[], nodes: TreeNode[], shownIds: number[]): SwitcherItem[] {
  const shown = new Set(shownIds);
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return matches.flatMap((match) => {
    const node = byId.get(match.node_id);
    if (!node || shown.has(node.id)) return [];
    return [{ node, path: nodePath(nodes, node), snippet: match.snippet }];
  });
}
