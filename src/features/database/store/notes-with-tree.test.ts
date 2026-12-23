import { describe, expect, test } from "bun:test";
import { makeRow } from "../model/test-fixtures";
import { settle } from "./fake-database";
import { notesWithTree } from "./notes-with-tree";

const node = makeRow(10, "One").node;

function setup() {
  const log: string[] = [];
  const calls = {
    createNode: async () => node,
    duplicateNode: async () => node,
    trashNode: async () => undefined,
    moveNode: async () => undefined,
    renameNode: async (_id: number, title: string) => ({ ...node, title }),
    getPageProperties: async () => ({ tags: [], status: "" as const, date: null, url: null }),
    setPageProperties: async () => ({ tags: [], status: "" as const, date: null, url: null }),
  };
  const tree = {
    reload: () => log.push("reload"),
    replace: ({ title }: { title: string }) => log.push(`replace ${title}`),
    closePage: (id: number) => log.push(`close ${id}`),
  };
  return { log, notes: notesWithTree(calls, tree, 0) };
}

describe("notesWithTree", () => {
  test("many new rows reload the page tree once", async () => {
    const { log, notes } = setup();
    await Promise.all([notes.createNode(1, 1, "page", "a"), notes.createNode(1, 1, "page", "b"), notes.duplicateNode(10)]);
    await settle();
    expect(log).toEqual(["reload"]);
  });

  test("a new title reaches the tree at once", async () => {
    const { log, notes } = setup();
    await notes.renameNode(10, "Two", "");
    expect(log).toEqual(["replace Two"]);
  });

  test("a trashed row closes where it is open", async () => {
    const { log, notes } = setup();
    await notes.trashNode(10);
    await settle();
    expect(log).toEqual(["close 10", "reload"]);
  });
});
