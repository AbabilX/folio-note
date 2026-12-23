import { describe, expect, test } from "bun:test";
import { nextInReading, positionOf, rangeBetween, spotNear, step, type GridShape } from "./grid-cursor";

const shape: GridShape = { rowIds: [10, 11, 12], refs: ["title", "status", "f:1"] };

describe("grid cursor", () => {
  test("knows where a cell is and that a removed one is nowhere", () => {
    expect(positionOf(shape, { rowId: 11, ref: "f:1" })).toEqual({ row: 1, column: 2 });
    expect(positionOf(shape, { rowId: 99, ref: "title" })).toBeNull();
    expect(positionOf(shape, null)).toBeNull();
  });

  test("moves and stops at the edges", () => {
    const start = { rowId: 10, ref: "title" } as const;
    expect(step(shape, start, 1, 1)).toEqual({ rowId: 11, ref: "status" });
    expect(step(shape, start, -1, -1)).toEqual(start);
    expect(step(shape, start, Infinity, Infinity)).toEqual({ rowId: 12, ref: "f:1" });
  });

  test("without a cell it starts at the first one", () => {
    expect(step(shape, null, 1, 0)).toEqual({ rowId: 10, ref: "title" });
    expect(step({ rowIds: [], refs: ["title"] }, null, 1, 0)).toBeNull();
  });

  test("Tab goes on to the next row and leaves at both ends", () => {
    expect(nextInReading(shape, { rowId: 10, ref: "f:1" }, 1)).toEqual({ rowId: 11, ref: "title" });
    expect(nextInReading(shape, { rowId: 11, ref: "title" }, -1)).toEqual({ rowId: 10, ref: "f:1" });
    expect(nextInReading(shape, { rowId: 12, ref: "f:1" }, 1)).toBeNull();
    expect(nextInReading(shape, { rowId: 10, ref: "title" }, -1)).toBeNull();
  });

  test("a range works in every direction and falls back to one cell", () => {
    const corner = { rowId: 12, ref: "status" } as const;
    expect(rangeBetween(shape, { rowId: 10, ref: "f:1" }, corner)).toEqual({ top: 0, bottom: 2, left: 1, right: 2 });
    expect(rangeBetween(shape, { rowId: 99, ref: "title" }, corner)).toEqual({ top: 2, bottom: 2, left: 1, right: 1 });
    expect(rangeBetween(shape, null, null)).toBeNull();
  });

  test("a spot past the end lands on the last cell", () => {
    expect(spotNear(shape, { row: 8, column: 8 })).toEqual({ rowId: 12, ref: "f:1" });
  });
});
