import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { filterTargets, moveTargets } from "./move-targets";

function node(id: number, parent_id: number | null, kind: TreeNode["kind"], title: string): TreeNode {
  return { id, space_id: 1, parent_id, kind, title, icon: "", position: id, attachment_id: null, updated_at: 0, favorite_at: null, trashed_at: null, locked: false, layout: "" };
}

const nodes = [
  node(1, null, "folder", "Work"),
  node(2, 1, "page", "Plan"),
  node(3, 2, "page", "Detail"),
  node(4, null, "page", "Diary"),
  node(5, 1, "file", "photo.png"),
];

describe("moveTargets", () => {
  test("lists top level first, then folders and pages with their path", () => {
    const targets = moveTargets(nodes, 4);
    expect(targets.map((target) => target.id)).toEqual([null, 1, 2, 3]);
    expect(targets[3].path).toBe("Work / Plan");
  });

  test("leaves out the moving item, everything inside it and files", () => {
    expect(moveTargets(nodes, 2).map((target) => target.id)).toEqual([null, 1, 4]);
  });

  test("leaves out places that would nest deeper than the limit", () => {
    const deep = Array.from({ length: 8 }, (_, index) => node(10 + index, index === 0 ? null : 9 + index, "page", `L${index + 1}`));
    const targets = moveTargets([...deep, node(30, null, "page", "Leaf")], 30);
    expect(targets.map((target) => target.id)).toEqual([null, 10, 11, 12, 13, 14, 15, 16]);
  });

  test("filters by title, ignoring case", () => {
    const targets = moveTargets(nodes, 4);
    expect(filterTargets(targets, "pla").map((target) => target.id)).toEqual([2]);
    expect(filterTargets(targets, "  ")).toHaveLength(4);
  });
});
