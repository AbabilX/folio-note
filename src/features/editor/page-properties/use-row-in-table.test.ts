import { expect, test } from "bun:test";
import { makeRow } from "../../database/model/test-fixtures";
import { createDatabaseStore } from "../../database/store/database-store";
import { createFakeDatabase, settle } from "../../database/store/fake-database";
import { rowInTable } from "./use-row-in-table";

test("an edit in the table is a new row, an edit of another row is not", async () => {
  const store = createDatabaseStore(createFakeDatabase().deps);
  store.getState().open(1);
  await settle();
  const before = rowInTable(store.getState(), 1, 10);
  expect(before?.node.title).toBe(makeRow(10, "One").node.title);
  store.getState().setCell(1, 11, "status", "done");
  await settle();
  expect(rowInTable(store.getState(), 1, 10)).toBe(before);
  store.getState().setCell(1, 10, "f:1", "new");
  await settle();
  expect(rowInTable(store.getState(), 1, 10)).not.toBe(before);
});

test("a page outside an open database is no row", () => {
  const store = createDatabaseStore(createFakeDatabase().deps);
  expect(rowInTable(store.getState(), null, 10)).toBeNull();
  expect(rowInTable(store.getState(), 1, 10)).toBeNull();
});
