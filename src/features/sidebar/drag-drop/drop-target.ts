import type { TreeNode } from "../../../lib/types";
import { fitsUnder } from "../tree/depth-limit";

export type DropZone = "above" | "below" | "inside";

export interface DropPlace {
  parentId: number | null;
  index: number;
}

export function dropZone(offsetY: number, rowHeight: number, canHoldChildren: boolean): DropZone {
  if (!canHoldChildren) return offsetY < rowHeight / 2 ? "above" : "below";
  if (offsetY < rowHeight * 0.25) return "above";
  if (offsetY > rowHeight * 0.75) return "below";
  return "inside";
}

export function isInsideOf(nodes: TreeNode[], nodeId: number, ancestorId: number): boolean {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  let current = byId.get(nodeId);
  while (current) {
    if (current.id === ancestorId) return true;
    current = current.parent_id === null ? undefined : byId.get(current.parent_id);
  }
  return false;
}

function siblingsWithout(nodes: TreeNode[], parentId: number | null, draggedId: number): TreeNode[] {
  return nodes
    .filter((node) => node.parent_id === parentId && node.id !== draggedId)
    .sort((a, b) => a.position - b.position);
}

export function resolveDrop(nodes: TreeNode[], draggedId: number, targetId: number, zone: DropZone): DropPlace | null {
  const target = nodes.find((node) => node.id === targetId);
  if (!target || isInsideOf(nodes, targetId, draggedId)) return null;

  if (zone === "inside") {
    if (target.kind === "file") return null;
    return { parentId: target.id, index: siblingsWithout(nodes, target.id, draggedId).length };
  }

  const siblings = siblingsWithout(nodes, target.parent_id, draggedId);
  const targetIndex = siblings.findIndex((node) => node.id === targetId);
  return { parentId: target.parent_id, index: zone === "above" ? targetIndex : targetIndex + 1 };
}

export function rootEnd(nodes: TreeNode[], draggedId: number): DropPlace {
  return { parentId: null, index: siblingsWithout(nodes, null, draggedId).length };
}

export function dropTooDeep(nodes: TreeNode[], draggedId: number, place: DropPlace): boolean {
  return !fitsUnder(nodes, place.parentId, draggedId);
}
