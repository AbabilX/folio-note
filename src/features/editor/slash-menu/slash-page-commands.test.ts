import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { installAppWindow } from "../../../lib/testing/fake-app-window";
import type { DatabaseViewInfo, TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabasePickerStore } from "../database-block/database-picker-store";
import { findDatabaseBlocks } from "../database-block/database-paragraphs";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { runSlashItem } from "./slash-commands";
import type { SlashItemId } from "./slash-items";

let nodes: TreeNode[];
let views: DatabaseViewInfo[];
let refusal: string;
let removeWindow = () => undefined as unknown;

function addNode(parentId: unknown, title: unknown): TreeNode {
  if (refusal) throw refusal;
  const node = makeNode(9, parentId as number, 0, { title: title as string });
  nodes = [...nodes, node];
  return node;
}

beforeEach(() => {
  nodes = [makeNode(1, null, 0)];
  views = [{ id: 1, database_id: 9, name: "Table", kind: "table", config: "{}", position: 0 }];
  refusal = "";
  removeWindow = installAppWindow({
    list_nodes: () => nodes,
    list_databases: () => [9],
    create_database: ({ parentId, title }) => addNode(parentId, title),
    create_node: ({ parentId, title }) => addNode(parentId, title),
    get_database: () => ({ node: nodes[1], fields: [], views, rows: [] }),
    add_database_view: ({ kind, name, config }) => {
      views = [...views, { id: 2, database_id: 9, name, kind, config, position: 1 } as DatabaseViewInfo];
      return views[1];
    },
    delete_database_view: ({ id }) => void (views = views.filter((view) => view.id !== id)),
  });
  useTreeStore.setState({ spaceId: 1, nodes, selectedId: 1, openFolders: [] });
});

afterEach(() => {
  removeWindow();
  useDatabasePickerStore.getState().close();
  useTreeStore.setState({ spaceId: null, nodes: [], selectedId: null });
});

async function run(id: SlashItemId) {
  const editor = headlessEditor(paragraph("/x"));
  runSlashItem(editor, { from: 1, to: 3 }, id, () => {}, 1);
  await new Promise((resolve) => setTimeout(resolve, 10));
  return editor;
}

describe("slash database views", () => {
  test("a board is made inside this page with a board as its only view, and shown in place", async () => {
    const editor = await run("boardView");
    expect(nodes[1]).toMatchObject({ parent_id: 1, title: "Untitled" });
    expect(views.map(({ kind, name }) => [kind, name])).toEqual([["board", "Board"]]);
    expect(JSON.parse(views[0].config).group).toBe("status");
    expect(findDatabaseBlocks(editor.state.doc)).toMatchObject([{ databaseId: 9, from: 0 }]);
    expect(useTreeStore.getState().selectedId).toBe(1);
  });

  test("a table keeps its first view, so it offers the quick starts", async () => {
    await run("tableView");
    expect(views.map(({ kind, config }) => [kind, config])).toEqual([["table", "{}"]]);
  });

  test("a refusal is told and leaves the page as it was", async () => {
    refusal = "Pages can be nested 8 levels deep at most";
    const editor = await run("listView");
    expect(JSON.stringify(useToastStore.getState())).toContain(refusal);
    expect(editor.state.doc.childCount).toBe(1);
  });
});

describe("slash pages", () => {
  test("Page makes one inside, leaves a link and opens it", async () => {
    const editor = await run("page");
    expect(editor.getMarkdown().trim()).toBe("[Untitled](folio://page/9)");
    expect(useTreeStore.getState().selectedId).toBe(9);
  });

  test("Linked database asks which one", async () => {
    const editor = await run("linkedDatabase");
    expect(useDatabasePickerStore.getState().editor).toBe(editor);
  });
});
