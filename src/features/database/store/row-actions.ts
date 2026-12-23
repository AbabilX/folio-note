import type { FieldRef } from "../model/field-ref";
import type { NewRowValues } from "../model/new-row-values";
import { writeCell } from "./cell-value";
import type { Lookup } from "./database-entry";
import { moveRowTo, removeRow } from "./snapshot-patches";
import type { StoreDeps } from "./store-deps";

export function createRowActions(entryOf: Lookup, deps: StoreDeps) {
  async function addRow(databaseId: number, { title = "", ...cells }: NewRowValues = {}): Promise<number | null> {
    const { session } = entryOf(databaseId);
    return session.run({
      reload: true,
      write: async () => {
        const database = session.shown()?.node;
        if (!database) throw "The database is not loaded yet";
        const node = await deps.notes.createNode(database.space_id, databaseId, "page", title);
        for (const [ref, value] of Object.entries(cells)) {
          await writeCell(deps, { rowId: node.id, ref: ref as FieldRef, from: null, to: value ?? null, icon: node.icon });
        }
        return node.id;
      },
    });
  }

  return {
    addRow,
    duplicateRow: (databaseId: number, rowId: number) =>
      entryOf(databaseId).session.run({ reload: true, write: async () => (await deps.notes.duplicateNode(rowId)).id }),
    trashRow: async (databaseId: number, rowId: number) => {
      await entryOf(databaseId).session.run({ patch: removeRow(rowId), write: () => deps.notes.trashNode(rowId) });
    },
    moveRow: async (databaseId: number, rowId: number, index: number) => {
      await entryOf(databaseId).session.run({ patch: moveRowTo(rowId, index), write: () => deps.notes.moveNode(rowId, databaseId, index) });
    },
  };
}
