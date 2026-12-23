import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { filterRows } from "./filter-rows";
import { operatorsFor, type FilterOp } from "./filter-operators";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const context = { today: "2026-03-11", weekStart: 1 };
const rows = [
  makeRow(1, "Alpha বাংলা", { status: "todo", tags: ["Work"], date: "2026-03-09", values: { 1: "hello", 2: "5", 3: "1", 4: "[1]", 5: "2026-03-11", 6: "1" } }),
  makeRow(2, "beta", { status: "done", date: "2026-03-18", values: { 2: "10", 3: "2", 4: "[1,2]", 5: "2026-02-28" } }),
  makeRow(3, "", {}),
];

const ids = (field: string, op: FilterOp, value = "") =>
  filterRows(rows, { filters: [{ id: 1, field, op, value }], match: "all" }, columns, context).map((row) => row.node.id);

describe("filterRows", () => {
  test("text", () => {
    expect(ids("title", "contains", "বাং")).toEqual([1]);
    expect(ids("title", "not_contains", "ALPHA")).toEqual([2, 3]);
    expect(ids("title", "is", "BETA")).toEqual([2]);
    expect(ids("title", "is_not", "beta")).toEqual([1, 3]);
    expect(ids("title", "starts_with", "al")).toEqual([1]);
    expect(ids("title", "empty")).toEqual([3]);
    expect(ids("title", "not_empty")).toEqual([1, 2]);
  });

  test("number", () => {
    expect(ids("f:2", "eq", "5")).toEqual([1]);
    expect(ids("f:2", "ne", "5")).toEqual([2, 3]);
    expect(ids("f:2", "lt", "10")).toEqual([1]);
    expect(ids("f:2", "gt", "5")).toEqual([2]);
    expect(ids("f:2", "le", "10")).toEqual([1, 2]);
    expect(ids("f:2", "ge", "10")).toEqual([2]);
    expect(ids("f:2", "empty")).toEqual([3]);
    expect(ids("f:2", "gt", "abc")).toEqual([1, 2, 3]);
  });

  test("select, status, multi select, tags, checkbox", () => {
    expect(ids("f:3", "is", "1")).toEqual([1]);
    expect(ids("f:3", "is_not", "1")).toEqual([2, 3]);
    expect(ids("f:3", "empty")).toEqual([3]);
    expect(ids("f:3", "is", "99")).toEqual([1, 2, 3]);
    expect(ids("status", "is", "done")).toEqual([2]);
    expect(ids("f:4", "contains", "2")).toEqual([2]);
    expect(ids("f:4", "not_contains", "2")).toEqual([1, 3]);
    expect(ids("f:4", "empty")).toEqual([3]);
    expect(ids("tags", "contains", "work")).toEqual([1]);
    expect(ids("f:6", "is", "1")).toEqual([1]);
    expect(ids("f:6", "is", "0")).toEqual([2, 3]);
  });

  test("dates", () => {
    expect(ids("date", "is", "2026-03-09")).toEqual([1]);
    expect(ids("date", "before", "2026-03-18")).toEqual([1]);
    expect(ids("date", "after", "2026-03-09")).toEqual([2]);
    expect(ids("f:5", "today")).toEqual([1]);
    expect(ids("date", "this_week")).toEqual([1]);
    expect(ids("f:5", "this_month")).toEqual([1]);
    expect(ids("date", "past")).toEqual([1]);
    expect(ids("date", "next_7_days")).toEqual([2]);
    expect(ids("date", "empty")).toEqual([3]);
  });

  test("week start moves the week", () => {
    const sunday = [makeRow(1, "a", { date: "2026-03-08" })];
    const config = { filters: [{ id: 1, field: "date", op: "this_week" as const, value: "" }], match: "all" as const };
    expect(filterRows(sunday, config, columns, context)).toHaveLength(0);
    expect(filterRows(sunday, config, columns, { ...context, weekStart: 7 })).toHaveLength(1);
  });

  test("a filter with no value filters nothing, any and all combine", () => {
    expect(ids("title", "contains")).toEqual([1, 2, 3]);
    const filters = [
      { id: 1, field: "status", op: "is" as const, value: "todo" },
      { id: 2, field: "f:2", op: "eq" as const, value: "10" },
      { id: 3, field: "title", op: "is" as const, value: "" },
    ];
    expect(filterRows(rows, { filters, match: "any" }, columns, context)).toHaveLength(2);
    expect(filterRows(rows, { filters, match: "all" }, columns, context)).toHaveLength(0);
  });

  test("operators are offered per kind", () => {
    expect(operatorsFor("checkbox").map((item) => item.op)).toEqual(["is"]);
    expect(operatorsFor("edited").map((item) => item.op)).toContain("next_7_days");
    expect(operatorsFor("url").map((item) => item.op)).toContain("starts_with");
  });
});
