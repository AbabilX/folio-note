import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { installAppWindow } from "../../../lib/testing/fake-app-window";
import { usePanesStore } from "../../../stores/panes-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { DATABASE_GONE, openDatabase } from "./open-database";

let removeWindow = () => undefined as unknown;
const elsewhere = makeNode(9, null, 0, { title: "Far", space_id: 1 });

beforeEach(() => {
  removeWindow = installAppWindow({
    list_nodes: () => [elsewhere],
    get_database: ({ pageId }) => {
      if (pageId !== 9) throw "page not found";
      return { node: elsewhere, fields: [], views: [], rows: [] };
    },
  });
  useSpacesStore.setState({ activeSpaceId: 1 });
  useTreeStore.setState({ spaceId: 1, nodes: [makeNode(4, null, 0, { title: "Trips" })], selectedId: null });
});

afterEach(() => {
  removeWindow();
  useTreeStore.setState({ spaceId: null, nodes: [], selectedId: null });
  usePanesStore.setState({ tabs: [], activeKey: null, sideOpen: false });
});

describe("openDatabase", () => {
  test("opens a database of this space as the page, or beside", async () => {
    await openDatabase(4, false);
    expect(useTreeStore.getState().selectedId).toBe(4);
    await openDatabase(4, true);
    expect(usePanesStore.getState().tabs).toMatchObject([{ nodeId: 4 }]);
  });

  test("finds one that the tree does not show", async () => {
    await openDatabase(9, false);
    expect(useTreeStore.getState().selectedId).toBe(9);
  });

  test("a missing one says so", async () => {
    await openDatabase(77, false);
    expect(JSON.stringify(useToastStore.getState())).toContain(DATABASE_GONE);
    expect(useTreeStore.getState().selectedId).toBeNull();
  });
});
