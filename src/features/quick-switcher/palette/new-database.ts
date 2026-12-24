import { databases } from "../../../lib/api-databases";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabaseIdsStore } from "../../database/store";
import { newItemParent } from "../../new-item/model/new-item-parent";

export async function createDatabaseHere(spaceId: number) {
  const tree = useTreeStore.getState();
  try {
    const node = await databases.create(spaceId, newItemParent(tree.nodes, tree.targetId), "Untitled database");
    await useDatabaseIdsStore.getState().load();
    await tree.load(spaceId);
    tree.select(node.id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
