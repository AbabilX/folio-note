import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useTreeStore } from "../../stores/tree-store";
import { createNewItem, isModalOpen } from "./create-new-item";

function canCreate(): boolean {
  return useTreeStore.getState().spaceId !== null && !isModalOpen();
}

export function useNewItemShortcuts() {
  useShortcut("new-page", () => {
    if (!canCreate()) return false;
    createNewItem("page");
  });
  useShortcut("new-folder", () => {
    if (!canCreate()) return false;
    createNewItem("folder");
  });
}
