import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabaseStore } from "../../database/store";
import { pathTo } from "../page-header/model/breadcrumb";

export function useDatabaseNode(databaseId: number): TreeNode | null {
  const inTree = useTreeStore((state) => state.nodes.find((node) => node.id === databaseId));
  const inSnapshot = useDatabaseStore((state) => state.databases[databaseId]?.snapshot?.node);
  return inTree ?? inSnapshot ?? null;
}

export function isInsideDatabase(nodes: TreeNode[], pageId: number, databaseId: number): boolean {
  return pageId === databaseId || pathTo(nodes, pageId).some((node) => node.id === databaseId);
}
