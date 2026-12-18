import type { TreeNode } from "../../../lib/types";
import { buildTree, type TreeItem } from "../../sidebar/tree/build-tree";
import { fitsUnder } from "../../sidebar/tree/depth-limit";

export interface MoveTarget {
  id: number | null;
  title: string;
  path: string;
}

export const TOP_LEVEL: MoveTarget = { id: null, title: "Top level", path: "" };

function collect(items: TreeItem[], movingId: number, parents: string[], targets: MoveTarget[]) {
  for (const { node, children } of items) {
    if (node.id === movingId || node.kind === "file") continue;
    const title = node.title || "Untitled";
    targets.push({ id: node.id, title, path: parents.join(" / ") });
    collect(children, movingId, [...parents, title], targets);
  }
}

export function moveTargets(nodes: TreeNode[], movingId: number): MoveTarget[] {
  const targets = [TOP_LEVEL];
  collect(buildTree(nodes), movingId, [], targets);
  return targets.filter((target) => target.id === null || fitsUnder(nodes, target.id, movingId));
}

export function filterTargets(targets: MoveTarget[], query: string): MoveTarget[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return targets;
  return targets.filter((target) => target.id !== null && target.title.toLowerCase().includes(wanted));
}
