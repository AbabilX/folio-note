import { describe, expect, test } from "bun:test";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { MAX_DEPTH } from "../../sidebar/tree/depth-limit";
import { newItemParent } from "./new-item-parent";

function chain(length: number) {
  return Array.from({ length }, (_, index) =>
    makeNode(index + 1, index === 0 ? null : index, 0, { kind: "folder" }),
  );
}

describe("newItemParent", () => {
  test("goes to the top level when nothing is picked", () => {
    expect(newItemParent([makeNode(1, null, 0)], null)).toBeNull();
  });

  test("goes inside a picked folder", () => {
    const nodes = [makeNode(1, null, 0, { kind: "folder" })];
    expect(newItemParent(nodes, 1)).toBe(1);
  });

  test("goes next to a picked page", () => {
    const nodes = [makeNode(1, null, 0, { kind: "folder" }), makeNode(2, 1, 0)];
    expect(newItemParent(nodes, 2)).toBe(1);
  });

  test("goes to the top level when the picked item is gone", () => {
    expect(newItemParent([makeNode(1, null, 0)], 42)).toBeNull();
  });

  test("steps up a level when the picked folder has no room inside", () => {
    const nodes = chain(MAX_DEPTH);
    expect(newItemParent(nodes, MAX_DEPTH)).toBe(MAX_DEPTH - 1);
  });
});
