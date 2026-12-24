import { describe, expect, test } from "bun:test";
import { createDatabaseStore } from "./database-store";
import { createFakeDatabase, settle } from "./fake-database";

async function setup() {
  const fake = createFakeDatabase();
  const store = createDatabaseStore(fake.deps);
  store.getState().open(1);
  await settle();
  return { ...fake, store, actions: store.getState() };
}

describe("undo after an agent changed the same cell", () => {
  test("keeps the newer value and says so", async () => {
    const { actions, server, store, errors } = await setup();
    actions.setCell(1, 10, "f:1", "mine");
    await settle();
    server.rows[0].values[1] = "agent";
    store.getState().reloadOpen();
    await settle();
    actions.undo(1);
    await settle();
    expect(server.rows[0].values[1]).toBe("agent");
    expect(errors).toHaveLength(1);
    expect(store.getState().databases[1].canRedo).toBe(false);
  });

  test("still takes back the other cells of the same step", async () => {
    const { actions, server, store } = await setup();
    actions.setCells(1, [{ rowId: 10, ref: "status", value: "todo" }, { rowId: 11, ref: "status", value: "todo" }]);
    await settle();
    server.rows[0].status = "done";
    store.getState().reloadOpen();
    await settle();
    actions.undo(1);
    await settle();
    expect(server.rows.map((row) => row.status)).toEqual(["done", ""]);
  });

  test("a title the store cleaned can still be taken back", async () => {
    const { actions, server, store } = await setup();
    for (const [typed, stored] of [["", "Untitled"], ["x".repeat(250), "x".repeat(200)]]) {
      server.rows[0].node.title = "One";
      store.getState().reloadOpen();
      await settle();
      actions.setCell(1, 10, "title", typed);
      await settle();
      server.rows[0].node.title = stored;
      store.getState().reloadOpen();
      await settle();
      actions.undo(1);
      await settle();
      expect(server.rows[0].node.title).toBe("One");
    }
  });
});
