import { describe, expect, test } from "bun:test";
import { makeRow } from "../model/test-fixtures";
import { createDatabaseStore } from "./database-store";
import { createFakeDatabase, settle } from "./fake-database";

async function openWith(rowCount: number) {
  const fake = createFakeDatabase();
  fake.server.rows = Array.from({ length: rowCount }, (_, index) => makeRow(index + 1, `Row ${index}`, { values: { 1: "old" } }));
  const store = createDatabaseStore(fake.deps);
  store.getState().open(1);
  await settle();
  const values = () => store.getState().databases[1].snapshot!.rows.map((row) => row.values[1]);
  return { ...fake, store, values };
}

describe("many cells at once", () => {
  test("clearing a long column shows at once and stays quick", async () => {
    const { store, values, server } = await openWith(3000);
    const started = performance.now();
    store.getState().setCells(1, server.rows.map((row) => ({ rowId: row.node.id, ref: "f:1", value: null })));
    expect(values().every((value) => value === undefined)).toBe(true);
    expect(performance.now() - started).toBeLessThan(200);
    store.getState().undo(1);
    expect(values().every((value) => value === "old")).toBe(true);
  });

  test("when one cell is refused the others stay and undo skips the refused one", async () => {
    const { store, values, deps, errors } = await openWith(3);
    const { setValue } = deps.databases;
    deps.databases.setValue = (rowId, fieldId, value) => (rowId === 2 ? Promise.reject("This page is locked in Folio Note") : setValue(rowId, fieldId, value));
    store.getState().setCells(1, [1, 2, 3].map((rowId) => ({ rowId, ref: "f:1", value: "new" })));
    await settle();
    expect(values()).toEqual(["new", "old", "new"]);
    expect(errors).toEqual(["This page is locked in Folio Note"]);
    deps.databases.setValue = setValue;
    store.getState().undo(1);
    await settle();
    expect(values()).toEqual(["old", "old", "old"]);
    expect(errors).toHaveLength(1);
  });
});
