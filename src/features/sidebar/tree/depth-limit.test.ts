import { describe, expect, test } from "bun:test";
import { depthOf, fitsUnder, indentDepth, roomBelow, subtreeHeight } from "./depth-limit";
import { makeNode } from "./test-nodes";

const chain = Array.from({ length: 8 }, (_, index) => makeNode(index + 1, index === 0 ? null : index, 0));
const branch = [makeNode(20, null, 1), makeNode(21, 20, 0), makeNode(22, 21, 0)];
const nodes = [...chain, ...branch];

describe("depth limit", () => {
  test("a top-level node is depth 1", () => {
    expect(depthOf(nodes, 1)).toBe(1);
    expect(depthOf(nodes, 8)).toBe(8);
  });

  test("height counts the deepest child", () => {
    expect(subtreeHeight(nodes, 20)).toBe(3);
    expect(subtreeHeight(nodes, 8)).toBe(1);
  });

  test("a new page fits only above the last level", () => {
    expect(fitsUnder(nodes, 7, null)).toBe(true);
    expect(fitsUnder(nodes, 8, null)).toBe(false);
    expect(fitsUnder(nodes, null, null)).toBe(true);
  });

  test("a moving branch must fit with its deepest child", () => {
    expect(fitsUnder(nodes, 5, 20)).toBe(true);
    expect(fitsUnder(nodes, 6, 20)).toBe(false);
  });

  test("a row at the last level has no room below", () => {
    expect(roomBelow(7)).toBe(true);
    expect(roomBelow(8)).toBe(false);
  });

  test("indent stops growing after depth 6", () => {
    expect(indentDepth(0)).toBe(0);
    expect(indentDepth(5)).toBe(5);
    expect(indentDepth(9)).toBe(5);
  });
});
