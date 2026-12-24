import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { installAppWindow } from "../../lib/testing/fake-app-window";
import type { TreeNode } from "../../lib/types";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { useDatabaseIdsStore } from "../database/store";
import { makeNode } from "../sidebar/tree/test-nodes";
import { createDatabase, turnIntoDatabase } from "./create-database";

let nodes: TreeNode[];
let databaseIds: number[];
let refusal: string;
let removeWindow = () => undefined as unknown;

beforeEach(() => {
  nodes = [makeNode(1, null, 0)];
  databaseIds = [];
  refusal = "";
  removeWindow = installAppWindow({
    list_nodes: () => nodes,
    list_databases: () => databaseIds,
    create_database: ({ parentId, title }) => {
      if (refusal) throw refusal;
      nodes = [...nodes, makeNode(2, parentId as number | null, 1, { title: title as string })];
      databaseIds = [2];
      return nodes[1];
    },
    make_database: () => {
      if (refusal) throw refusal;
      databaseIds = [1];
      return nodes[0];
    },
  });
  useTreeStore.setState({ spaceId: 1, nodes, selectedId: null, openFolders: [] });
  useDatabaseIdsStore.setState({ ids: new Set(), isLoaded: true });
});

afterEach(() => {
  removeWindow();
  useTreeStore.setState({ spaceId: null, nodes: [], selectedId: null, openFolders: [] });
});

describe("new databases", () => {
  test("is known as a database before it opens", async () => {
    await createDatabase(1);
    expect(useDatabaseIdsStore.getState().ids.has(2)).toBe(true);
    expect(useTreeStore.getState()).toMatchObject({ selectedId: 2, openFolders: [1] });
  });

  test("a page turns into one in place", async () => {
    await turnIntoDatabase(nodes[0]);
    expect(useDatabaseIdsStore.getState().ids.has(1)).toBe(true);
    expect(useTreeStore.getState().nodes).toHaveLength(1);
  });

  test("a refusal is shown and nothing changes", async () => {
    refusal = "This page is locked in Folio Note";
    await createDatabase(null);
    await turnIntoDatabase(nodes[0]);
    expect(JSON.stringify(useToastStore.getState())).toContain(refusal);
    expect(useDatabaseIdsStore.getState().ids.size).toBe(0);
    expect(useTreeStore.getState().selectedId).toBeNull();
  });
});
