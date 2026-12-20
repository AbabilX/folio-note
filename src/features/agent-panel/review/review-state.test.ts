import { describe, expect, test } from "bun:test";
import type { TurnChangeItem, UndoStep } from "../model/changes-model";
import { addReviewed, cleanReviewed, pendingItems, stepsWithout, wasReverted } from "./review-state";

function item(nodeId: number): TurnChangeItem {
  return { nodeId, kind: "page", action: "edited", title: "", added: 0, removed: 0, trashed: false, tools: [] };
}

describe("pendingItems", () => {
  test("hides reviewed items", () => {
    expect(pendingItems([item(1), item(2)], [2]).map((entry) => entry.nodeId)).toEqual([1]);
  });
});

describe("stepsWithout", () => {
  test("drops body edits of handled pages but keeps their other steps", () => {
    const steps: UndoStep[] = [
      { nodeId: 1, kind: "page", action: "edited", tool: "edit_lines" },
      { nodeId: 1, kind: "page", action: "renamed", tool: "rename_node" },
      { nodeId: 2, kind: "page", action: "edited", tool: "edit_lines" },
    ];
    expect(stepsWithout(steps, [1])).toEqual([steps[1], steps[2]]);
  });
});

describe("addReviewed", () => {
  test("merges ids per reply and forgets the oldest replies past the limit", () => {
    let map = addReviewed({}, "r1", [1], 2);
    map = addReviewed(map, "r1", [2, 1], 2);
    expect(map).toEqual({ r1: [1, 2] });
    map = addReviewed(map, "r2", [3], 2);
    map = addReviewed(map, "r3", [4], 2);
    expect(map).toEqual({ r2: [3], r3: [4] });
  });
});

describe("cleanReviewed", () => {
  test("keeps only reply ids with number lists", () => {
    expect(cleanReviewed({ r1: [1, "x", 2], r2: "bad", r3: null })).toEqual({ r1: [1, 2] });
    expect(cleanReviewed("nope")).toEqual({});
    expect(cleanReviewed([1])).toEqual({});
  });
});

describe("wasReverted", () => {
  test("remembers reverted items apart from kept ones", () => {
    const reverted = addReviewed({}, "r1", [3], 10);
    expect(wasReverted(reverted, "r1", 3)).toBe(true);
    expect(wasReverted(reverted, "r1", 4)).toBe(false);
    expect(wasReverted(reverted, "r2", 3)).toBe(false);
  });
});
