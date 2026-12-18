import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { filterTrash } from "./filter-trash";

function node(id: number, title: string, trashedAt: number): TreeNode {
  return {
    id,
    space_id: 1,
    parent_id: null,
    kind: "page",
    title,
    icon: "",
    position: 0,
    attachment_id: null,
    updated_at: 0,
    favorite_at: null,
    trashed_at: trashedAt,
    locked: false,
    layout: "",
  };
}

const items = [node(1, "Old plan", 100), node(2, "Budget", 300), node(3, "", 200)];

describe("filterTrash", () => {
  test("newest trashed item comes first", () => {
    expect(filterTrash(items, "").map((item) => item.id)).toEqual([2, 3, 1]);
  });

  test("the query matches titles without caring about case", () => {
    expect(filterTrash(items, "  PLAN ").map((item) => item.id)).toEqual([1]);
  });

  test("an untitled item matches the word Untitled", () => {
    expect(filterTrash(items, "untitled").map((item) => item.id)).toEqual([3]);
  });
});
