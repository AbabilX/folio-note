import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { fromLabel } from "./from-label";

function node(id: number, parentId: number | null, title: string): TreeNode {
  return {
    id,
    space_id: 1,
    parent_id: parentId,
    kind: "page",
    title,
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

const known = [node(1, null, "Projects"), node(2, 1, "Cairn"), node(3, 2, "Notes")];

describe("fromLabel", () => {
  test("a top level item comes from Top level", () => {
    expect(fromLabel(node(9, null, "Loose"), known)).toBe("Top level");
  });

  test("a nested item lists its parents", () => {
    expect(fromLabel(node(9, 3, "Draft"), known)).toBe("Projects / Cairn / Notes");
  });

  test("a parent that no longer exists falls back to Top level", () => {
    expect(fromLabel(node(9, 42, "Draft"), known)).toBe("Top level");
  });

  test("an untitled parent reads as Untitled", () => {
    expect(fromLabel(node(9, 4, "Draft"), [node(4, null, "")])).toBe("Untitled");
  });
});
