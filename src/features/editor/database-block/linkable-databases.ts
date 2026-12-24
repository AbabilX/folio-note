import type { TreeNode } from "../../../lib/types";
import { isInsideDatabase } from "./database-node";

export function linkableDatabases(nodes: TreeNode[], databaseIds: ReadonlySet<number>, pageId: number): TreeNode[] {
  return nodes
    .filter((node) => databaseIds.has(node.id) && node.trashed_at === null && !isInsideDatabase(nodes, pageId, node.id))
    .sort((left, right) => right.updated_at - left.updated_at);
}
