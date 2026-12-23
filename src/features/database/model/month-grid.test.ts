import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { monthGrid, placeRows, weekStartFor, weekdayOf, addDays } from "./month-grid";
import { FIELDS, makeRow } from "./test-fixtures";

describe("monthGrid", () => {
  test("six weeks starting on the week start", () => {
    const grid = monthGrid(2026, 3, 1);
    expect(grid).toHaveLength(6);
    expect(grid.every((week) => week.length === 7)).toBe(true);
    expect(grid[0][0]).toBe("2026-02-23");
    expect(grid[5][6]).toBe("2026-04-05");
    expect(monthGrid(2026, 3, 7)[0][0]).toBe("2026-03-01");
    expect(monthGrid(2026, 3, 6)[0][0]).toBe("2026-02-28");
  });

  test("no slips over year ends, leap days and clock changes", () => {
    const days = monthGrid(2024, 2, 1).flat();
    expect(days).toContain("2024-02-29");
    expect(new Set(days).size).toBe(42);
    expect(monthGrid(2027, 1, 1)[0][0]).toBe("2026-12-28");
    expect(addDays("2026-03-28", 2)).toBe("2026-03-30");
    expect(weekdayOf("2026-03-01")).toBe(7);
  });

  test("week start comes from the locale with a fallback", () => {
    expect(weekStartFor("en-US")).toBe(7);
    expect(weekStartFor("en-GB")).toBe(1);
    expect(weekStartFor("not a locale!!")).toBe(1);
  });

  test("places rows on days", () => {
    const rows = [makeRow(1, "a", { date: "2026-03-02" }), makeRow(2, "b", { date: "2026-03-02" }), makeRow(3, "c")];
    const placed = placeRows(rows, listColumns(FIELDS), "date");
    expect(placed.get("2026-03-02")?.map((row) => row.node.id)).toEqual([1, 2]);
    expect(placed.size).toBe(1);
    expect(placeRows(rows, listColumns(FIELDS), null).size).toBe(1);
    expect(placeRows(rows, listColumns(FIELDS), "edited").get("2026-01-15")).toHaveLength(3);
  });
});
