import { describe, expect, test } from "bun:test";
import { runHooks } from "../../../lib/testing/hook-runner";
import type { GridShape } from "./model/grid-cursor";
import { useCellCursor } from "./use-cell-cursor";

function setup() {
  const shape: GridShape = { rowIds: [10, 11, 12], refs: ["title", "status", "f:1"] };
  return { shape, cursor: runHooks(() => useCellCursor(shape)) };
}

describe("useCellCursor", () => {
  test("starts nowhere and selects one cell", () => {
    const { cursor } = setup();
    expect(cursor()).toMatchObject({ active: null, range: null, editing: false });
    cursor().select({ rowId: 11, ref: "status" });
    expect(cursor()).toMatchObject({ active: { rowId: 11, ref: "status" }, range: { top: 1, bottom: 1, left: 1, right: 1 } });
  });

  test("extending keeps the first corner, a plain move drops it", () => {
    const { cursor } = setup();
    cursor().select({ rowId: 10, ref: "title" });
    cursor().select({ rowId: 11, ref: "status" }, true);
    cursor().select({ rowId: 12, ref: "f:1" }, true);
    expect(cursor().range).toEqual({ top: 0, bottom: 2, left: 0, right: 2 });
    cursor().select({ rowId: 12, ref: "title" });
    expect(cursor().range).toEqual({ top: 2, bottom: 2, left: 0, right: 0 });
  });

  test("the cell follows its row when the order changes", () => {
    const { shape, cursor } = setup();
    cursor().select({ rowId: 10, ref: "f:1" });
    shape.rowIds = [12, 11, 10];
    expect(cursor().range).toEqual({ top: 2, bottom: 2, left: 2, right: 2 });
  });

  test("when its row is gone the cursor stays at that place and editing stops", () => {
    const { shape, cursor } = setup();
    cursor().edit({ rowId: 11, ref: "status" }, "x");
    expect(cursor()).toMatchObject({ editing: true, draft: "x" });
    shape.rowIds = [10, 12];
    expect(cursor()).toMatchObject({ active: { rowId: 12, ref: "status" }, editing: false });
    shape.rowIds = [];
    expect(cursor()).toMatchObject({ active: null, range: null });
  });

  test("a late goodbye from an old editor does not close the new one", () => {
    const { cursor } = setup();
    cursor().edit({ rowId: 10, ref: "title" }, null);
    cursor().edit({ rowId: 11, ref: "title" }, null);
    cursor().stopEditing({ rowId: 10, ref: "title" });
    expect(cursor().editing).toBe(true);
    cursor().stopEditing({ rowId: 11, ref: "title" });
    expect(cursor()).toMatchObject({ editing: false, active: { rowId: 11, ref: "title" } });
  });
});
