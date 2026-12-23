import { create } from "zustand";
import { createCellActions } from "./cell-actions";
import { CLOSED, createDatabaseEntry, type DatabaseEntry, type DatabaseState } from "./database-entry";
import { createFieldActions } from "./field-actions";
import { createRowActions } from "./row-actions";
import type { StoreDeps } from "./store-deps";
import { createViewActions } from "./view-actions";

type Actions = ReturnType<typeof createCellActions> &
  ReturnType<typeof createRowActions> &
  ReturnType<typeof createFieldActions> &
  ReturnType<typeof createViewActions>;

export interface DatabaseStore extends Actions {
  databases: Record<number, DatabaseState>;
  open: (databaseId: number) => void;
  close: (databaseId: number) => void;
  reloadOpen: () => void;
}

export function createDatabaseStore(deps: StoreDeps) {
  return create<DatabaseStore>((set) => {
    const entries = new Map<number, DatabaseEntry>();

    const publish = (databaseId: number) => (change: Partial<DatabaseState>) =>
      set((state) => ({ databases: { ...state.databases, [databaseId]: { ...(state.databases[databaseId] ?? CLOSED), ...change } } }));

    function entryOf(databaseId: number): DatabaseEntry {
      const found = entries.get(databaseId) ?? createDatabaseEntry(databaseId, deps, publish(databaseId));
      entries.set(databaseId, found);
      return found;
    }

    return {
      databases: {},
      open: (databaseId) => {
        const entry = entryOf(databaseId);
        entry.openCount += 1;
        publish(databaseId)({});
        void entry.session.load();
      },
      close: (databaseId) => {
        const entry = entryOf(databaseId);
        entry.drafts.flushAll();
        entry.openCount = Math.max(0, entry.openCount - 1);
      },
      reloadOpen: () => {
        for (const entry of entries.values()) if (entry.openCount > 0) void entry.session.load();
      },
      ...createCellActions(entryOf, deps),
      ...createRowActions(entryOf, deps),
      ...createFieldActions(entryOf, deps),
      ...createViewActions(entryOf, deps),
    };
  });
}
