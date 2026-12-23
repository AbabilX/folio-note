import type { DatabaseSnapshot } from "../../../lib/types";
import { createEditHistory } from "./edit-history";
import { createOptimisticSession } from "./optimistic-session";
import type { StoreDeps } from "./store-deps";
import { createViewDrafts } from "./view-drafts";

export interface DatabaseState {
  snapshot: DatabaseSnapshot | null;
  error: string | null;
  canUndo: boolean;
  canRedo: boolean;
}

export const CLOSED: DatabaseState = { snapshot: null, error: null, canUndo: false, canRedo: false };

export function createDatabaseEntry(databaseId: number, deps: StoreDeps, publish: (change: Partial<DatabaseState>) => void) {
  const history = createEditHistory();
  let snapshot: DatabaseSnapshot | null = null;
  const session = createOptimisticSession<DatabaseSnapshot>({
    read: () => deps.databases.get(databaseId),
    onChange: (next) => {
      snapshot = next;
      publish({ snapshot, error: null });
    },
    onError: deps.onError,
    onLoadError: (error) => {
      if (!snapshot) publish({ error: String(error) });
    },
  });
  const showHistory = () => publish({ canUndo: history.canUndo(), canRedo: history.canRedo() });

  return { databaseId, session, history, showHistory, drafts: createViewDrafts(session, deps), openCount: 0 };
}

export type DatabaseEntry = ReturnType<typeof createDatabaseEntry>;
export type Lookup = (databaseId: number) => DatabaseEntry;
