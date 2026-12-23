import { describe, expect, test } from "bun:test";
import { listColumns, findColumn } from "../../../model/field-ref";
import { groupRows } from "../../../model/group-rows";
import { FIELDS, makeRow } from "../../../model/test-fixtures";
import { planDrop, slotWithout } from "./drop-plan";

const columns = listColumns(FIELDS);
const rows = [
  makeRow(1, "a", { status: "todo" }),
  makeRow(2, "b", { status: "done" }),
  makeRow(3, "c", { status: "todo" }),
  makeRow(4, "d", { status: "done" }),
  makeRow(5, "e", { status: "todo" }),
];
const base = { column: findColumn(columns, "status")!, groups: groupRows(rows, columns, "status"), allRows: rows, sorted: false, canReorder: true };

describe("planDrop", () => {
  test("changes the group and the place when dropped before a card", () => {
    expect(planDrop({ ...base, rowId: 1, fromKey: "todo", toKey: "done", slot: 1 })).toEqual({ value: "done", moveTo: 2 });
  });

  test("dropping at the end goes after the last card", () => {
    expect(planDrop({ ...base, rowId: 1, fromKey: "todo", toKey: "done", slot: 2 })).toEqual({ value: "done", moveTo: 3 });
  });

  test("moves within a column", () => {
    expect(planDrop({ ...base, rowId: 5, fromKey: "todo", toKey: "todo", slot: 0 })).toEqual({ moveTo: 0 });
    expect(planDrop({ ...base, rowId: 1, fromKey: "todo", toKey: "todo", slot: 2 })).toEqual({ moveTo: 4 });
  });

  test("a drop that changes nothing is no plan", () => {
    expect(planDrop({ ...base, rowId: 1, fromKey: "todo", toKey: "todo", slot: 0 })).toBeNull();
    expect(planDrop({ ...base, rowId: 3, fromKey: "todo", toKey: "todo", slot: 1 })).toBeNull();
  });

  test("with a sort or no reordering only the group changes", () => {
    for (const patch of [{ sorted: true }, { canReorder: false }]) {
      expect(planDrop({ ...base, ...patch, rowId: 1, fromKey: "todo", toKey: "done", slot: 0 })).toEqual({ value: "done" });
      expect(planDrop({ ...base, ...patch, rowId: 5, fromKey: "todo", toKey: "todo", slot: 0 })).toBeNull();
    }
  });

  test("the empty group clears the value", () => {
    expect(planDrop({ ...base, rowId: 1, fromKey: "todo", toKey: "", slot: 0 })).toEqual({ value: null });
  });

  test("a label card swaps only the label it was dragged from", () => {
    const labelled = [makeRow(1, "a", { values: { 4: "[1]" } })];
    const column = findColumn(columns, "f:4")!;
    const plan = planDrop({ ...base, column, allRows: labelled, groups: groupRows(labelled, columns, "f:4"), rowId: 1, fromKey: "1", toKey: "2", slot: 0 });
    expect(plan).toEqual({ value: "[2]" });
  });

  test("slotWithout ignores the dragged card in its own column", () => {
    expect(slotWithout(3, [1, 3, 5], 1)).toBe(2);
    expect(slotWithout(0, [1, 3, 5], 1)).toBe(0);
    expect(slotWithout(2, [7, 8], 1)).toBe(2);
  });
});
