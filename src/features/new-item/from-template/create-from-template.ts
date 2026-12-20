import { notes } from "../../../lib/api-notes";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { localDate, localTime } from "../../daily-note/model/local-clock";
import { newItemParent } from "../model/new-item-parent";

export async function createFromTemplate(template: TreeNode) {
  const tree = useTreeStore.getState();
  const spaceId = tree.spaceId;
  if (spaceId === null) return;
  const parentId = newItemParent(tree.nodes, tree.targetId);
  const now = new Date();
  try {
    const page = await notes.createFromTemplate(template.id, spaceId, parentId, null, localDate(now), localTime(now));
    await tree.load(spaceId);
    const current = useTreeStore.getState();
    if (parentId !== null && !current.openFolders.includes(parentId)) current.toggleFolder(parentId);
    current.select(page.id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
