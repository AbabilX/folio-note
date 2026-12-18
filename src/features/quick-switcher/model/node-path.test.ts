import { describe, expect, test } from "bun:test";
import { nodePath } from "./node-path";
import { node } from "./test-nodes";

const nodes = [node(1, null, "folder", "Work"), node(2, 1, "folder", ""), node(3, 2, "page", "Plan"), node(4, null, "page", "Diary")];

describe("nodePath", () => {
  test("joins the parent titles with a slash", () => {
    expect(nodePath(nodes, nodes[2])).toBe("Work / Untitled");
  });

  test("is empty for a top level item", () => {
    expect(nodePath(nodes, nodes[3])).toBe("");
  });
});
