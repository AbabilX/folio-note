import type { DatabaseField, FieldKind, FieldOption } from "../../../lib/types";
import type { Lookup } from "./database-entry";
import { changeList, moveInList, upsertIn } from "./snapshot-patches";
import type { StoreDeps } from "./store-deps";

export function createFieldActions(entryOf: Lookup, { databases }: StoreDeps) {
  const run = (databaseId: number) => entryOf(databaseId).session.run;

  return {
    addField: (databaseId: number, name: string, kind: FieldKind): Promise<DatabaseField | null> =>
      run(databaseId)({ write: () => databases.addField(databaseId, name, kind), settle: (field) => upsertIn("fields", field) }),
    updateField: async (databaseId: number, fieldId: number, name: string, options: FieldOption[]) => {
      await run(databaseId)({
        reload: true,
        patch: changeList("fields", (fields) => fields.map((field) => (field.id === fieldId ? { ...field, name, options } : field))),
        write: () => databases.updateField(fieldId, name, options),
      });
    },
    moveField: async (databaseId: number, fieldId: number, index: number) => {
      await run(databaseId)({ patch: moveInList("fields", fieldId, index), write: () => databases.moveField(fieldId, index) });
    },
    deleteField: async (databaseId: number, fieldId: number) => {
      await run(databaseId)({
        reload: true,
        patch: changeList("fields", (fields) => fields.filter((field) => field.id !== fieldId)),
        write: () => databases.deleteField(fieldId),
      });
    },
  };
}
