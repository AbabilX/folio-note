import { describe, expect, test } from "bun:test";
import { makeNode } from "../tree/test-nodes";
import { visibleIds } from "./filter-tree";

const nodes = [
  makeNode(1, null, 0, { title: "Projects", kind: "folder" }),
  makeNode(2, 1, 0, { title: "Folio roadmap" }),
  makeNode(3, 2, 0, { title: "বাংলা নোট" }),
  makeNode(4, null, 1, { title: "Recipes" }),
];

describe("visibleIds", () => {
  test("empty query shows nothing special", () => {
    expect(visibleIds(nodes, "  ")).toBeNull();
  });

  test("keeps matches and their ancestors", () => {
    const ids = visibleIds(nodes, "ROADMAP");
    expect(ids && [...ids].sort()).toEqual([1, 2]);
  });

  test("matches Bangla titles", () => {
    const ids = visibleIds(nodes, "বাংলা");
    expect(ids && [...ids].sort()).toEqual([1, 2, 3]);
  });

  test("no match gives an empty set", () => {
    expect(visibleIds(nodes, "zzz")?.size).toBe(0);
  });

  test("also keeps pages found by their text, with their folders", () => {
    const ids = visibleIds(nodes, "nothing-in-titles", [3]);
    expect(ids && [...ids].sort()).toEqual([1, 2, 3]);
  });
});
