import type { DatabaseViewInfo, ViewKind } from "../../../lib/types";
import type { Lookup } from "./database-entry";
import { changeList, moveInList, upsertIn } from "./snapshot-patches";
import type { StoreDeps } from "./store-deps";

export function createViewActions(entryOf: Lookup, { databases }: StoreDeps) {
  return {
    saveViewConfig: (databaseId: number, viewId: number, config: string) => entryOf(databaseId).drafts.save(viewId, config),
    flushViews: (databaseId: number) => entryOf(databaseId).drafts.flushAll(),
    addView: (databaseId: number, kind: ViewKind, name: string, config: string): Promise<DatabaseViewInfo | null> =>
      entryOf(databaseId).session.run({
        write: () => databases.addView(databaseId, kind, name, config),
        settle: (view) => upsertIn("views", view),
      }),
    renameView: async (databaseId: number, viewId: number, name: string) => {
      const { session, drafts } = entryOf(databaseId);
      drafts.flush(viewId);
      const config = () => session.shown()?.views.find((view) => view.id === viewId)?.config ?? "{}";
      await session.run({
        patch: changeList("views", (views) => views.map((view) => (view.id === viewId ? { ...view, name } : view))),
        write: () => databases.updateView(viewId, name, config()),
      });
    },
    moveView: async (databaseId: number, viewId: number, index: number) => {
      await entryOf(databaseId).session.run({ patch: moveInList("views", viewId, index), write: () => databases.moveView(viewId, index) });
    },
    deleteView: async (databaseId: number, viewId: number) => {
      const { session, drafts } = entryOf(databaseId);
      drafts.cancel(viewId);
      await session.run({
        patch: changeList("views", (views) => views.filter((view) => view.id !== viewId)),
        write: () => databases.deleteView(viewId),
      });
    },
  };
}
