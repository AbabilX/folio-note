import { describe, expect, test } from "bun:test";
import type { DatabaseViewInfo } from "../../../lib/types";
import { listColumns } from "../model/field-ref";
import { FIELDS } from "../model/test-fixtures";
import { parseViewConfig } from "../model/view-config";
import { addNewView, changeViewKind, deleteView, duplicateView, type ViewStore } from "./view-commands";

const columns = listColumns(FIELDS);
const makeView = (id: number, name: string, config = "{}"): DatabaseViewInfo => ({ id, database_id: 1, name, kind: "table", config, position: id });
const views = [makeView(1, "Table"), makeView(2, "My plan", '{"wrap":true}')];

function setup(refuse = false) {
  const log: string[] = [];
  const store: ViewStore = {
    addView: async (_id, kind, name, config) => {
      log.push(`add ${kind} ${name}`);
      return refuse ? null : { ...makeView(9, name, config), kind };
    },
    moveView: async (_id, viewId, index) => void log.push(`move ${viewId} to ${index}`),
    deleteView: async (_id, viewId) => void log.push(`delete ${viewId}`),
  };
  return { log, context: { databaseId: 1, views, columns, store, onSelect: (id: number) => void log.push(`select ${id}`) } };
}

describe("view commands", () => {
  test("a new view gets a free name and opens", async () => {
    const { log, context } = setup();
    await addNewView("table", context);
    expect(log).toEqual(["add table Table 2", "select 9"]);
  });

  test("a copy lands next to the view it came from", async () => {
    const { log, context } = setup();
    await duplicateView(views[0], context);
    expect(log).toEqual(["add table Table 2", "move 9 to 1", "select 9"]);
  });

  test("another kind takes the same place and keeps a name the user chose", async () => {
    const { log, context } = setup();
    await changeViewKind(views[1], "board", context);
    expect(log).toEqual(["add board My plan", "move 9 to 1", "select 9", "delete 2"]);
    const plain = setup();
    await changeViewKind(views[0], "board", plain.context);
    expect(plain.log[0]).toBe("add board Board");
  });

  test("a name that only starts like the kind is the user's own", async () => {
    const { log, context } = setup();
    const own = makeView(3, "Table of trips");
    await changeViewKind(own, "list", { ...context, views: [...views, own] });
    expect(log[0]).toBe("add list Table of trips");
  });

  test("nothing is deleted when the new kind could not be made", async () => {
    const { log, context } = setup(true);
    await changeViewKind(views[1], "board", context);
    await changeViewKind(views[0], "table", context);
    expect(log).toEqual(["add board My plan"]);
  });

  test("deleting opens the neighbour first", async () => {
    const { log, context } = setup();
    await deleteView(views[1], context);
    expect(log).toEqual(["select 1", "delete 2"]);
  });

  test("the copied config keeps what the view shows", async () => {
    let saved = "";
    const { context } = setup();
    context.store.addView = async (_id, _kind, _name, config) => ((saved = config), null);
    await changeViewKind(views[1], "board", context);
    expect(parseViewConfig(saved, columns, "board").wrap).toBe(true);
    expect(parseViewConfig(saved, columns, "board").hidden).toEqual([]);
  });
});
