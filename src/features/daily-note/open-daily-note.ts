import { notes } from "../../lib/api-notes";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { localDate, localTime } from "./model/local-clock";

export async function openDailyNote(date?: string) {
  const tree = useTreeStore.getState();
  const spaceId = tree.spaceId;
  if (spaceId === null) return;
  const now = new Date();
  try {
    const note = await notes.openDailyNote(spaceId, date ?? localDate(now), localTime(now));
    await tree.load(spaceId);
    const journalId = note.node.parent_id;
    const current = useTreeStore.getState();
    if (journalId !== null && !current.openFolders.includes(journalId)) current.toggleFolder(journalId);
    current.select(note.node.id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
