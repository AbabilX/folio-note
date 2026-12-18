import { describe, expect, test } from "bun:test";
import { visibleTreeNodes } from "./hide-pinned";
import { makeNode } from "./test-nodes";

const folder = makeNode(1, null, 0, { kind: "folder" });
const inFolder = makeNode(2, 1, 0);
const deepFolder = makeNode(3, 1, 1, { kind: "folder" });
const deepPage = makeNode(4, 3, 0);
const loose = makeNode(5, null, 1);
const nodes = [folder, inFolder, deepFolder, deepPage, loose];

const ids = (list: { id: number }[]) => list.map((node) => node.id);

describe("visibleTreeNodes", () => {
  test("keeps every node when nothing is pinned", () => {
    expect(ids(visibleTreeNodes(nodes, []))).toEqual([1, 2, 3, 4, 5]);
  });

  test("hides a pinned page", () => {
    expect(ids(visibleTreeNodes(nodes, [5]))).toEqual([1, 2, 3, 4]);
  });

  test("hides a pinned folder with its whole subtree", () => {
    expect(ids(visibleTreeNodes(nodes, [1]))).toEqual([5]);
    expect(ids(visibleTreeNodes(nodes, [3]))).toEqual([1, 2, 5]);
  });

  test("ignores pins from other spaces", () => {
    expect(ids(visibleTreeNodes(nodes, [99]))).toEqual([1, 2, 3, 4, 5]);
  });

  test("survives a broken parent loop", () => {
    const loopA = makeNode(7, 8, 0);
    const loopB = makeNode(8, 7, 0);
    expect(ids(visibleTreeNodes([loopA, loopB], [1]))).toEqual([7, 8]);
  });
});
