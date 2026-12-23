import { describe, expect, test } from "bun:test";
import { createFakeDatabase, settle } from "./fake-database";
import { createDatabaseStore } from "./database-store";

async function setup() {
  const fake = createFakeDatabase();
  const store = createDatabaseStore(fake.deps);
  store.getState().open(1);
  await settle();
  const shown = () => store.getState().databases[1].snapshot!;
  const row = (id: number) => shown().rows.find((item) => item.node.id === id)!;
  return { ...fake, store, actions: store.getState(), shown, row };
}

describe("cells", () => {
  test("shows at once, writes in order, undoes and redoes", async () => {
    const { actions, row, server, control, release, store } = await setup();
    control.hold = true;
    actions.setCell(1, 10, "f:1", "new");
    actions.setCell(1, 10, "title", "Renamed");
    expect(row(10).values[1]).toBe("new");
    expect(row(10).node.title).toBe("Renamed");
    await release();
    expect(server.rows[0].node.title).toBe("Renamed");
    expect(store.getState().databases[1].canUndo).toBe(true);
    actions.undo(1);
    actions.undo(1);
    await settle();
    expect(server.rows[0].values[1]).toBe("old");
    expect(server.rows[0].node.title).toBe("One");
    actions.redo(1);
    await settle();
    expect(server.rows[0].values[1]).toBe("new");
    expect(store.getState().databases[1].canRedo).toBe(true);
  });

  test("a failed write rolls back with a toast and leaves no undo step", async () => {
    const { actions, row, control, errors, store } = await setup();
    control.fail = "value";
    actions.setCell(1, 10, "f:1", "new");
    await settle();
    expect(row(10).values[1]).toBe("old");
    expect(errors).toEqual(["This page is locked in Folio Note"]);
    expect(store.getState().databases[1].canUndo).toBe(false);
  });

  test("an unchanged or read only value writes nothing", async () => {
    const { actions, log } = await setup();
    actions.setCell(1, 10, "f:1", "old");
    actions.setCell(1, 10, "edited", "2026-01-01");
    actions.setCell(1, 999, "title", "x");
    await settle();
    expect(log).toEqual([]);
  });

  test("properties keep tags added elsewhere, undo included", async () => {
    const { actions, server } = await setup();
    server.rows[1].tags = ["a", "agent"];
    actions.setProperties(1, 11, { tags: ["a", "mine"], status: "done" });
    await settle();
    expect(server.rows[1].tags).toEqual(["a", "agent", "mine"]);
    expect(server.rows[1].status).toBe("done");
    actions.undo(1);
    await settle();
    expect(server.rows[1].tags).toEqual(["a", "agent"]);
    expect(server.rows[1].status).toBe("");
  });

  test("a live reload does not hide a value still being written", async () => {
    const { actions, row, server, control, release, store } = await setup();
    control.hold = true;
    actions.setCell(1, 10, "f:1", "mine");
    server.rows[1].node.title = "agent";
    store.getState().reloadOpen();
    await settle();
    expect(row(10).values[1]).toBe("mine");
    expect(row(11).node.title).toBe("agent");
    await release();
    expect(row(10).values[1]).toBe("mine");
  });
});

describe("odd writes", () => {
  test("damaged tag text is refused and never wedges the store", async () => {
    const { actions, row, log } = await setup();
    for (const bad of ["{", "5", "[1]"]) actions.setCell(1, 11, "tags", bad);
    await settle();
    expect(row(11).tags).toEqual(["a"]);
    expect(log).toEqual([]);
  });

  test("after a failed first edit, undoing the second returns the stored value", async () => {
    const fake = createFakeDatabase();
    const write = fake.deps.databases.setValue;
    let calls = 0;
    fake.deps.databases.setValue = (...args) => (++calls === 1 ? Promise.reject("busy") : write(...args));
    const store = createDatabaseStore(fake.deps);
    store.getState().open(1);
    await settle();
    store.getState().setCell(1, 10, "f:1", "lost");
    store.getState().setCell(1, 10, "f:1", "kept");
    await settle();
    store.getState().undo(1);
    await settle();
    expect(fake.server.rows[0].values[1]).toBe("old");
  });
});

describe("rows, fields and views", () => {
  test("adds a row with its values and returns the id", async () => {
    const { actions, row, log } = await setup();
    expect(await actions.addRow(1, { title: "Trip", "f:2": "[1]", status: "todo" })).toBe(12);
    expect(row(12).values[2]).toBe("[1]");
    expect(row(12).status).toBe("todo");
    expect(log[0]).toBe("create Trip");
  });

  test("duplicates, moves and trashes rows", async () => {
    const { actions, shown } = await setup();
    const ids = () => shown().rows.map((item) => item.node.id);
    await actions.duplicateRow(1, 10);
    expect(ids()).toEqual([10, 11, 13]);
    await actions.moveRow(1, 13, 0);
    expect(ids()).toEqual([13, 10, 11]);
    await actions.trashRow(1, 13);
    expect(ids()).toEqual([10, 11]);
  });

  test("adds, updates and deletes fields", async () => {
    const { actions, shown } = await setup();
    expect((await actions.addField(1, "Cost", "number"))?.name).toBe("Cost");
    await actions.updateField(1, 1, "Memo", []);
    expect(shown().fields[0].name).toBe("Memo");
    await actions.deleteField(1, 1);
    expect(shown().fields.map((field) => field.id)).toEqual([2, 3]);
  });

  test("saves a view config once after a pause and keeps it through a reload", async () => {
    const { actions, shown, log, store } = await setup();
    actions.saveViewConfig(1, 5, '{"a":1}');
    actions.saveViewConfig(1, 5, '{"a":2}');
    store.getState().reloadOpen();
    await settle();
    expect(shown().views[0].config).toBe('{"a":2}');
    expect(log).toEqual([]);
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(log).toEqual(['view Table {"a":2}']);
  });

  test("closing flushes a waiting config", async () => {
    const { actions, log } = await setup();
    actions.saveViewConfig(1, 5, "{}x");
    actions.close(1);
    await settle();
    expect(log).toEqual(["view Table {}x"]);
  });

  test("renames with the newest config and deleting drops a waiting one", async () => {
    const { actions, server, log, shown } = await setup();
    actions.saveViewConfig(1, 5, '{"a":3}');
    await actions.renameView(1, 5, "Mine");
    expect(server.views[0]).toMatchObject({ name: "Mine", config: '{"a":3}' });
    expect((await actions.addView(1, "board", "Board", "{}"))?.id).toBe(6);
    actions.saveViewConfig(1, 5, '{"a":4}');
    await actions.deleteView(1, 5);
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(log[log.length - 1]).toBe("deleteView");
    expect(shown().views.some((view) => view.id === 5)).toBe(false);
  });

  test("a first load that fails is reported", async () => {
    const fake = createFakeDatabase();
    fake.deps.databases.get = () => Promise.reject("gone");
    const store = createDatabaseStore(fake.deps);
    store.getState().open(9);
    await settle();
    expect(store.getState().databases[9]).toMatchObject({ snapshot: null, error: "gone" });
  });
});
