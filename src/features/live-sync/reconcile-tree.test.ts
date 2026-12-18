import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../lib/types";
import { reconcileLiveTree } from "./reconcile-tree";

function node(id: number, parent_id: number | null = null, kind: TreeNode["kind"] = "page"): TreeNode {
  return {
    id,
    space_id: 1,
    parent_id,
    kind,
    title: `Node ${id}`,
    icon: "",
    position: 0,
    attachment_id: null,
    updated_at: 0,
    favorite_at: null,
    trashed_at: null,
    locked: false,
    layout: "",
  };
}

describe("reconcileLiveTree", () => {
  test("clears selectedId when the open page is trashed or moved out", () => {
    const prev = [node(1), node(2)];
    const next = [node(1)];
    expect(reconcileLiveTree(prev, next, 2, [])).toEqual({
      selectedId: null,
      openFolders: [],
      removedSelected: true,
    });
  });

  test("keeps selectedId when still present and expands ancestor folders of new or moved items", () => {
    const prev = [node(10, null, "folder"), node(11, 10, "folder"), node(1, null, "page")];
    const next = [node(10, null, "folder"), node(11, 10, "folder"), node(1, null, "page"), node(2, 11, "page")];
    expect(reconcileLiveTree(prev, next, 1, [])).toEqual({
      selectedId: 1,
      openFolders: [11, 10],
      removedSelected: false,
    });
  });

  test("expands target folder when an existing page is moved inside it", () => {
    const prev = [node(10, null, "folder"), node(1, null, "page")];
    const next = [node(10, null, "folder"), node(1, 10, "page")];
    expect(reconcileLiveTree(prev, next, 1, [])).toEqual({
      selectedId: 1,
      openFolders: [10],
      removedSelected: false,
    });
  });
});
