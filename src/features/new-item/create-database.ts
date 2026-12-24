import { databases } from "../../lib/api-databases";
import type { TreeNode } from "../../lib/types";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { useDatabaseIdsStore } from "../database/store";

const NEW_TITLE = "Untitled";

async function showInTree(spaceId: number) {
  await useDatabaseIdsStore.getState().load();
  if (useTreeStore.getState().spaceId === spaceId) await useTreeStore.getState().load(spaceId);
}

export async function makeDatabase(spaceId: number, parentId: number | null): Promise<TreeNode> {
  const node = await databases.create(spaceId, parentId, NEW_TITLE);
  await showInTree(spaceId);
  return node;
}

export async function createDatabase(parentId: number | null) {
  const { spaceId, openFolders, toggleFolder, select } = useTreeStore.getState();
  if (spaceId === null) return;
  try {
    const node = await makeDatabase(spaceId, parentId);
    if (parentId !== null && !openFolders.includes(parentId)) toggleFolder(parentId);
    select(node.id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}

export async function turnIntoDatabase(page: TreeNode) {
  try {
    useTreeStore.getState().replace(await databases.makeFromPage(page.id));
    await showInTree(page.space_id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
