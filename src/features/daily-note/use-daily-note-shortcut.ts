import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useTreeStore } from "../../stores/tree-store";
import { isModalOpen } from "../new-item/create-new-item";
import { openDailyNote } from "./open-daily-note";

export function useDailyNoteShortcut() {
  useShortcut("open-daily-note", () => {
    if (useTreeStore.getState().spaceId === null || isModalOpen()) return false;
    void openDailyNote();
  });
}
