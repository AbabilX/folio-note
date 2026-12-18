import { describe, expect, test } from "bun:test";
import { isOutsideGrid, movedPastThreshold, nextKeyboardIndex, reorder, shiftBetween, slotAfterMove, targetIndexFor } from "./sort-math";

const cell = (left: number, top: number) => ({ left, top, width: 40, height: 40 });
const threeByTwo = [cell(0, 0), cell(50, 0), cell(100, 0), cell(0, 50), cell(50, 50)];

describe("targetIndexFor", () => {
  test("picks the cell under the pointer", () => {
    expect(targetIndexFor({ x: 20, y: 20 }, threeByTwo)).toBe(0);
    expect(targetIndexFor({ x: 120, y: 10 }, threeByTwo)).toBe(2);
    expect(targetIndexFor({ x: 60, y: 70 }, threeByTwo)).toBe(4);
  });

  test("picks the nearest cell when the pointer is in a gap or empty slot", () => {
    expect(targetIndexFor({ x: 46, y: 20 }, threeByTwo)).toBe(1);
    expect(targetIndexFor({ x: 115, y: 85 }, threeByTwo)).toBe(4);
  });

  test("returns 0 when there are no cells", () => {
    expect(targetIndexFor({ x: 5, y: 5 }, [])).toBe(0);
  });
});

describe("slotAfterMove", () => {
  test("tiles between the old and new place shift one step back when moving forward", () => {
    expect(slotAfterMove(0, 1, 3)).toBe(0);
    expect(slotAfterMove(2, 1, 3)).toBe(1);
    expect(slotAfterMove(3, 1, 3)).toBe(2);
    expect(slotAfterMove(4, 1, 3)).toBe(4);
  });

  test("tiles between shift one step forward when moving backward", () => {
    expect(slotAfterMove(0, 3, 1)).toBe(0);
    expect(slotAfterMove(1, 3, 1)).toBe(2);
    expect(slotAfterMove(2, 3, 1)).toBe(3);
    expect(slotAfterMove(4, 3, 1)).toBe(4);
  });

  test("nothing moves when the target is the start", () => {
    expect(slotAfterMove(2, 2, 2)).toBe(2);
  });
});

describe("reorder", () => {
  test("moves an item forward and backward without changing the input", () => {
    const list = ["a", "b", "c", "d"];
    expect(reorder(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(reorder(list, 3, 1)).toEqual(["a", "d", "b", "c"]);
    expect(list).toEqual(["a", "b", "c", "d"]);
  });

  test("clamps an index past the end", () => {
    expect(reorder(["a", "b", "c"], 0, 9)).toEqual(["b", "c", "a"]);
  });
});

describe("pointer helpers", () => {
  test("a drag starts only after the pointer moves past the threshold", () => {
    expect(movedPastThreshold({ x: 0, y: 0 }, { x: 3, y: 0 }, 4)).toBe(false);
    expect(movedPastThreshold({ x: 0, y: 0 }, { x: 3, y: 3 }, 4)).toBe(true);
  });

  test("outside means beyond the grid plus a margin", () => {
    const grid = { left: 0, top: 0, width: 140, height: 90 };
    expect(isOutsideGrid({ x: 150, y: 40 }, grid, 20)).toBe(false);
    expect(isOutsideGrid({ x: 170, y: 40 }, grid, 20)).toBe(true);
    expect(isOutsideGrid({ x: 40, y: -25 }, grid, 20)).toBe(true);
  });

  test("shift is the distance between two cells", () => {
    expect(shiftBetween(threeByTwo[0], threeByTwo[4])).toEqual({ x: 50, y: 50 });
  });

  test("keyboard moves stay inside the list", () => {
    expect(nextKeyboardIndex(0, -1, 3)).toBe(0);
    expect(nextKeyboardIndex(0, 1, 3)).toBe(1);
    expect(nextKeyboardIndex(2, 1, 3)).toBe(2);
  });
});
