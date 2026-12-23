import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { filterRows } from "./filter-rows";
import { newRowValues } from "./new-row-values";
import type { Filter } from "./view-config";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const context = { today: "2026-03-11", weekStart: 1 };
const filter = (field: string, op: Filter["op"], value: string, id = 1): Filter => ({ id, field, op, value });
const values = (filters: Filter[], group?: { ref: string; key: string }, match: "all" | "any" = "all") =>
  newRowValues({ filters, match }, columns, context, group);

describe("newRowValues", () => {
  test("takes the group and the is/contains filters", () => {
    expect(
      values(
        [filter("title", "contains", "Trip"), filter("f:4", "contains", "1", 2), filter("tags", "contains", "Work", 3), filter("f:2", "eq", "4", 4), filter("f:6", "is", "1", 5), filter("f:5", "today", "", 6)],
        { ref: "status", key: "doing" },
      ),
    ).toEqual({ title: "Trip", "f:4": "[1]", tags: '["Work"]', "f:2": "4", "f:6": "1", "f:5": "2026-03-11", status: "doing" });
  });

  test("the new row passes the filters it was made for", () => {
    const filters = [filter("f:4", "contains", "1"), filter("f:4", "contains", "2", 2), filter("f:3", "is", "2", 3)];
    const made = values(filters);
    const row = makeRow(1, "", { values: { 3: made["f:3"], 4: made["f:4"] } });
    expect(filterRows([row], { filters, match: "all" }, columns, context)).toHaveLength(1);
  });

  test("group wins over filters, empty group sets nothing", () => {
    expect(values([filter("f:3", "is", "1")], { ref: "f:3", key: "2" })).toEqual({ "f:3": "2" });
    expect(values([filter("f:3", "is", "1")], { ref: "f:3", key: "" })).toEqual({});
    expect(values([], { ref: "f:4", key: "2" })).toEqual({ "f:4": "[2]" });
  });

  test("ignores any-match filters, blank, unknown and invalid values", () => {
    expect(values([filter("f:3", "is", "1")], undefined, "any")).toEqual({});
    expect(
      values([filter("f:3", "is", "99"), filter("f:7", "contains", "nothing", 2), filter("edited", "is", "2026-01-01", 3), filter("f:5", "is", "soon", 4), filter("f:6", "is", "0", 5), filter("title", "is", "", 6), filter("f:2", "gt", "3", 7)]),
    ).toEqual({});
    expect(values([filter("url", "is", "https://a.com/")])).toEqual({ url: "https://a.com/" });
  });
});
