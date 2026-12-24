import type { TreeNode } from "../../../lib/types";

export function withoutDatabaseRows(nodes: TreeNode[], databaseIds: ReadonlySet<number>): TreeNode[] {
  if (databaseIds.size === 0) return nodes;
  const byId = new Map(nodes.map((node) => [node.id, node]));

  function isInsideRow(node: TreeNode): boolean {
    let current: TreeNode | undefined = node;
    for (let steps = 0; current && steps <= nodes.length; steps += 1) {
      const parentId: number | null = current.parent_id;
      if (parentId === null) return false;
      if (current.kind === "page" && databaseIds.has(parentId)) return true;
      current = byId.get(parentId);
    }
    return false;
  }

  return nodes.filter((node) => !isInsideRow(node));
}
