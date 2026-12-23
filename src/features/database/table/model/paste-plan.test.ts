import { describe, expect, test } from "bun:test";
import { listColumns } from "../../model/field-ref";
import { FIELDS, makeRow } from "../../model/test-fixtures";
import { pastePlan } from "./paste-plan";

const columns = listColumns(FIELDS).filter(({ ref }) => ["title", "status", "f:2"].includes(ref));
const locked = makeRow(12, "Locked");
locked.node.locked = true;
const rows = [makeRow(10, "One"), makeRow(11, "Two"), locked];
const cell = (row: number, column: number) => ({ top: row, bottom: row, left: column, right: column });
const plan = (cells: string[][], range: Parameters<typeof pastePlan>[0]["range"]) => pastePlan({ cells, rows, columns, range, today: "2026-12-24" });

describe("pastePlan", () => {
  test("fills cells to the right and below", () => {
    expect(plan([["A", "Done"], ["B", "To do"]], cell(0, 0))).toEqual({
      changes: [
        { rowId: 10, ref: "title", value: "A" },
        { rowId: 10, ref: "status", value: "done" },
        { rowId: 11, ref: "title", value: "B" },
        { rowId: 11, ref: "status", value: "todo" },
      ],
      newRows: [],
      skipped: 0,
    });
  });

  test("one value fills the whole selection", () => {
    const { changes } = plan([["5"]], { top: 0, bottom: 1, left: 2, right: 2 });
    expect(changes).toEqual([{ rowId: 10, ref: "f:2", value: "5" }, { rowId: 11, ref: "f:2", value: "5" }]);
  });

  test("a value that does not fit and a locked row are left and counted", () => {
    expect(plan([["Done", "many"], ["Done", "2"], ["Done", "3"]], cell(0, 1))).toEqual({
      changes: [
        { rowId: 10, ref: "status", value: "done" },
        { rowId: 11, ref: "status", value: "done" },
        { rowId: 11, ref: "f:2", value: "2" },
      ],
      newRows: [],
      skipped: 3,
    });
  });

  test("rows past the end become new rows", () => {
    const { changes, newRows } = plan([["Two again", "done"], ["x", ""], ["New", "done"], ["", ""]], cell(1, 0));
    expect(changes).toHaveLength(2);
    expect(newRows).toEqual([{ title: "New", status: "done" }]);
  });

  test("columns past the end are dropped and counted", () => {
    expect(plan([["1", "extra"]], cell(0, 2)).skipped).toBe(1);
  });
});
