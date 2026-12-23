import type { TreeNode } from "../../lib/types";
import { useSpacesStore } from "../../stores/spaces-store";
import { useTasksPageStore } from "../../stores/tasks-page-store";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { folderChain } from "../quick-switcher/model/folder-chain";

export async function openTaskPage(page: TreeNode): Promise<void> {
  try {
    if (useSpacesStore.getState().activeSpaceId !== page.space_id) useSpacesStore.getState().switchTo(page.space_id);
    if (useTreeStore.getState().spaceId !== page.space_id) await useTreeStore.getState().load(page.space_id);
    if (!useTasksPageStore.getState().open) return;
    const { nodes, openFolders, select } = useTreeStore.getState();
    useTreeStore.setState({ openFolders: [...new Set([...openFolders, ...folderChain(nodes, page)])] });
    select(page.id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
