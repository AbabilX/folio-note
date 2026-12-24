import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { findByType } from "../../../lib/testing/element-tree";
import { runHooks } from "../../../lib/testing/hook-runner";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabaseIdsStore } from "../../database/store";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { isInsideDatabase } from "./database-node";
import { InlineDatabase } from "./inline-database";
import { DATABASE_GONE } from "./open-database";

const nodes = [makeNode(1, null, 0), makeNode(4, null, 1, { title: "ভ্রমণ" }), makeNode(5, 4, 0), makeNode(6, 5, 0)];

beforeEach(() => {
  useTreeStore.setState({ nodes });
  useDatabaseIdsStore.setState({ ids: new Set([4]), isLoaded: true });
});

afterEach(() => {
  useTreeStore.setState({ nodes: [] });
  useDatabaseIdsStore.setState({ ids: new Set(), isLoaded: false });
});

function draw(pageId: number, databaseId = 4) {
  const block = { key: "k", databaseId, viewId: 8, title: "Old title" };
  const drawn = runHooks(() => InlineDatabase({ block, pageId, onView: () => undefined }))();
  return { heading: findByType(drawn, "DatabaseHeading"), view: findByType(drawn, "DatabaseView"), text: JSON.stringify(drawn) };
}

describe("a database inside a page", () => {
  test("has a heading that opens it and the live database on its own view", () => {
    const { heading, view } = draw(1);
    expect(heading?.props.node.title).toBe("ভ্রমণ");
    expect(view?.props).toMatchObject({ databaseId: 4, inline: true, viewId: 8 });
  });

  test("inside its own description, a row or a page in a row it is only a card", () => {
    for (const pageId of [4, 5, 6]) {
      const { heading, view, text } = draw(pageId);
      expect(heading).not.toBeNull();
      expect(view).toBeNull();
      expect(text).toContain("database-card");
    }
  });

  test("a missing one says so, but not before the databases are known", () => {
    expect(draw(1, 99).text).toContain(DATABASE_GONE);
    useDatabaseIdsStore.setState({ ids: new Set(), isLoaded: false });
    expect(draw(1, 99).view).not.toBeNull();
  });

  test("a page that is not in the tree is not inside", () => {
    expect(isInsideDatabase(nodes, 77, 4)).toBe(false);
    expect(isInsideDatabase([], 4, 4)).toBe(true);
  });
});
