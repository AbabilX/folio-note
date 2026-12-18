import { describe, expect, test } from "bun:test";
import { makeNode } from "../../tree/test-nodes";
import { childrenOf } from "./folder-children";

describe("childrenOf", () => {
  test("lists direct children by position, skipping trashed ones", () => {
    const nodes = [
      makeNode(2, 1, 1),
      makeNode(3, 1, 0, { kind: "folder" }),
      makeNode(4, 3, 0),
      makeNode(5, 1, 2, { trashed_at: 10 }),
      makeNode(6, null, 0),
    ];
    expect(childrenOf(nodes, 1).map((node) => node.id)).toEqual([3, 2]);
    expect(childrenOf(nodes, 3).map((node) => node.id)).toEqual([4]);
    expect(childrenOf(nodes, 9)).toEqual([]);
  });
});
