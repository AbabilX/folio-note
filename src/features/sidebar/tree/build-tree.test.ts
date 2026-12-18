import { describe, expect, test } from "bun:test";
import { buildTree } from "./build-tree";
import { makeNode } from "./test-nodes";

describe("buildTree", () => {
  test("nests children under their parent", () => {
    const tree = buildTree([makeNode(1, null, 0), makeNode(2, 1, 0), makeNode(3, 2, 0)]);
    expect(tree.length).toBe(1);
    expect(tree[0].children[0].node.id).toBe(2);
    expect(tree[0].children[0].children[0].node.id).toBe(3);
  });

  test("sorts siblings by position", () => {
    const tree = buildTree([makeNode(1, null, 2), makeNode(2, null, 0), makeNode(3, null, 1)]);
    expect(tree.map((item) => item.node.id)).toEqual([2, 3, 1]);
  });

  test("puts nodes with a missing parent at the root", () => {
    const tree = buildTree([makeNode(5, 99, 0)]);
    expect(tree[0].node.id).toBe(5);
  });

  test("empty list gives empty tree", () => {
    expect(buildTree([])).toEqual([]);
  });
});
