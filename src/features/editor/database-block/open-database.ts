import { databases } from "../../../lib/api-databases";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { openMapNode } from "../../file-map/open-map-node";

export const DATABASE_GONE = "This database is not here any more";

async function findDatabase(databaseId: number): Promise<TreeNode> {
  const inTree = useTreeStore.getState().nodes.find((node) => node.id === databaseId);
  return inTree ?? (await databases.get(databaseId)).node;
}

export async function openDatabase(databaseId: number, beside: boolean) {
  try {
    await openMapNode(await findDatabase(databaseId), beside);
  } catch {
    useToastStore.getState().show(DATABASE_GONE);
  }
}
