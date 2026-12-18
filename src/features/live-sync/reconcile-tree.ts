import type { TreeNode } from "../../lib/types";

export interface ReconciledTree {
  selectedId: number | null;
  openFolders: number[];
  removedSelected: boolean;
}

export function reconcileLiveTree(
  prevNodes: TreeNode[],
  nextNodes: TreeNode[],
  selectedId: number | null,
  openFolders: number[],
): ReconciledTree {
  const prevMap = new Map(prevNodes.map((node) => [node.id, node]));
  const nextMap = new Map(nextNodes.map((node) => [node.id, node]));

  const removedSelected = selectedId !== null && !nextMap.has(selectedId);
  const nextSelectedId = removedSelected ? null : selectedId;

  const openSet = new Set(openFolders);
  for (const node of nextNodes) {
    const before = prevMap.get(node.id);
    const appearedHere = !before || before.parent_id !== node.parent_id;
    if (!appearedHere || node.parent_id === null) continue;
    let parentId: number | null = node.parent_id;
    let guard = 0;
    while (parentId !== null && guard < 16) {
      openSet.add(parentId);
      parentId = nextMap.get(parentId)?.parent_id ?? null;
      guard += 1;
    }
  }

  return { selectedId: nextSelectedId, openFolders: [...openSet], removedSelected };
}
