import { databases } from "../../../lib/api-databases";
import { notes } from "../../../lib/api-notes";
import { useToastStore } from "../../../stores/toast-store";
import { useLiveSyncStore } from "../../live-sync/live-sync-store";
import { createDatabaseIdsStore } from "./database-ids-store";
import { createDatabaseStore } from "./database-store";
import { notesWithTree } from "./notes-with-tree";
import { pageTree } from "./page-tree";

export type { CellChange } from "./cell-actions";
export { rawCell } from "./cell-value";
export type { DatabaseState } from "./database-entry";

export const useDatabaseStore = createDatabaseStore({
  databases,
  notes: notesWithTree(notes, pageTree, 60),
  onError: (error) => useToastStore.getState().show(String(error)),
  saveDelay: 500,
});

export const useDatabaseIdsStore = createDatabaseIdsStore(databases.list);

useLiveSyncStore.subscribe((state, previous) => {
  if (state.tick === previous.tick) return;
  useDatabaseStore.getState().reloadOpen();
  void useDatabaseIdsStore.getState().load();
});
