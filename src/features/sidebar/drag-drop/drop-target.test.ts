import { describe, expect, test } from "bun:test";
import { makeNode } from "../tree/test-nodes";
import { dropTooDeep, dropZone, resolveDrop } from "./drop-target";

const nodes = [
  makeNode(1, null, 0, { kind: "folder" }),
  makeNode(2, null, 1),
  makeNode(3, null, 2),
  makeNode(4, 1, 0),
  makeNode(5, 1, 1),
  makeNode(6, 4, 0),
  makeNode(7, null, 3, { kind: "file" }),
];

describe("dropZone", () => {
  test("top quarter is above, bottom quarter below, middle inside", () => {
    expect(dropZone(2, 40, true)).toBe("above");
    expect(dropZone(38, 40, true)).toBe("below");
    expect(dropZone(20, 40, true)).toBe("inside");
  });

  test("rows that cannot hold children split in half", () => {
    expect(dropZone(15, 40, false)).toBe("above");
    expect(dropZone(25, 40, false)).toBe("below");
  });
});

describe("resolveDrop", () => {
  test("dropping above a root sibling", () => {
    expect(resolveDrop(nodes, 3, 2, "above")).toEqual({ parentId: null, index: 1 });
  });

  test("index excludes the dragged node when moving down", () => {
    expect(resolveDrop(nodes, 1, 3, "below")).toEqual({ parentId: null, index: 2 });
  });

  test("inside appends at the end of the children", () => {
    expect(resolveDrop(nodes, 2, 1, "inside")).toEqual({ parentId: 1, index: 2 });
  });

  test("moving a child inside its own parent keeps the count right", () => {
    expect(resolveDrop(nodes, 4, 1, "inside")).toEqual({ parentId: 1, index: 1 });
  });

  test("refuses dropping into its own descendant", () => {
    expect(resolveDrop(nodes, 1, 6, "inside")).toBeNull();
    expect(resolveDrop(nodes, 1, 4, "below")).toBeNull();
  });

  test("refuses dropping onto itself", () => {
    expect(resolveDrop(nodes, 2, 2, "above")).toBeNull();
  });

  test("refuses dropping inside a file", () => {
    expect(resolveDrop(nodes, 2, 7, "inside")).toBeNull();
  });

  test("moving into a nested folder", () => {
    expect(resolveDrop(nodes, 3, 6, "above")).toEqual({ parentId: 4, index: 0 });
  });
});

describe("dropTooDeep", () => {
  const deep = Array.from({ length: 8 }, (_, index) => makeNode(40 + index, index === 0 ? null : 39 + index, 0));
  const all = [...deep, makeNode(60, null, 1)];

  test("refuses a place past the nesting limit", () => {
    expect(dropTooDeep(all, 60, { parentId: 47, index: 0 })).toBe(true);
    expect(dropTooDeep(all, 60, { parentId: 46, index: 0 })).toBe(false);
    expect(dropTooDeep(all, 60, { parentId: null, index: 0 })).toBe(false);
  });
});
