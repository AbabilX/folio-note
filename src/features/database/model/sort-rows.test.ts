import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { filterRows } from "./filter-rows";
import { sortRows } from "./sort-rows";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const ids = (rows: ReturnType<typeof makeRow>[], ...sorts: [string, "asc" | "desc"][]) =>
  sortRows(rows, sorts.map(([field, direction]) => ({ field, direction })), columns).map((row) => row.node.id);

describe("sortRows", () => {
  test("numbers as numbers, empty always last", () => {
    const rows = [makeRow(1, "", { values: { 2: "10" } }), makeRow(2, ""), makeRow(3, "", { values: { 2: "9" } })];
    expect(ids(rows, ["f:2", "asc"])).toEqual([3, 1, 2]);
    expect(ids(rows, ["f:2", "desc"])).toEqual([1, 3, 2]);
  });

  test("text is numeric aware, Bangla too", () => {
    const rows = [makeRow(1, "item 10"), makeRow(2, "item 2"), makeRow(3, "খ"), makeRow(4, "ক")];
    expect(ids(rows, ["title", "asc"])).toEqual([2, 1, 4, 3]);
  });

  test("select by option order, status by progress", () => {
    const rows = [makeRow(1, "", { status: "done", values: { 3: "2" } }), makeRow(2, "", { status: "todo", values: { 3: "1" } }), makeRow(3, "", { status: "doing" })];
    expect(ids(rows, ["f:3", "asc"])).toEqual([2, 1, 3]);
    expect(ids(rows, ["status", "asc"])).toEqual([2, 3, 1]);
  });

  test("several sorts and stable order", () => {
    const rows = [makeRow(1, "b", { values: { 2: "1" } }), makeRow(2, "a", { values: { 2: "2" } }), makeRow(3, "a", { values: { 2: "1" } }), makeRow(4, "a", { values: { 2: "1" } })];
    expect(ids(rows, ["title", "asc"], ["f:2", "desc"])).toEqual([2, 3, 4, 1]);
    expect(ids(rows)).toEqual([1, 2, 3, 4]);
    expect(rows[0].node.id).toBe(1);
  });

  test("filters and sorts 5000 rows in under 100 ms", () => {
    const rows = Array.from({ length: 5000 }, (_, index) =>
      makeRow(index, `কাজ ${(index * 7919) % 5000}`, { status: "todo", values: { 2: String(index % 100), 3: "1", 4: "[1,2]" } }),
    );
    const started = performance.now();
    const found = filterRows(rows, { filters: [{ id: 1, field: "title", op: "contains", value: "কাজ" }, { id: 2, field: "f:4", op: "contains", value: "1" }], match: "all" }, columns, { today: "2026-01-01", weekStart: 1 });
    const sorted = sortRows(found, [{ field: "f:2", direction: "asc" }, { field: "title", direction: "asc" }], columns);
    expect(performance.now() - started).toBeLessThan(100);
    expect(sorted).toHaveLength(5000);
  });
});
