import { describe, expect, test } from "bun:test";
import { makeNode } from "../tree/test-nodes";
import { favoritesOf } from "./favorites";

describe("favoritesOf", () => {
  test("keeps starred items in the order they were starred", () => {
    const nodes = [
      makeNode(1, null, 0, { favorite_at: 300 }),
      makeNode(2, null, 1),
      makeNode(3, 1, 0, { favorite_at: 100 }),
    ];
    expect(favoritesOf(nodes).map((node) => node.id)).toEqual([3, 1]);
  });
});
