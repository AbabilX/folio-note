import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { boardGroupRef, groupDropValue, groupRows } from "./group-rows";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const rows = [
  makeRow(1, "a", { status: "done", values: { 3: "2", 4: "[1,2]", 6: "1" } }),
  makeRow(2, "b", { status: "todo", values: { 3: "99", 4: "[9]" } }),
];
const summary = (ref: string) => groupRows(rows, columns, ref).map((group) => [group.label, group.rows.map((row) => row.node.id)]);

describe("groupRows", () => {
  test("status", () => {
    expect(summary("status")).toEqual([["No Status", []], ["To do", [2]], ["In progress", []], ["Done", [1]]]);
  });

  test("select keeps option order and unknown ids go to the empty group", () => {
    expect(summary("f:3")).toEqual([["No Priority", [2]], ["High", []], ["Low", [1]]]);
  });

  test("multi select puts a row in each group", () => {
    expect(summary("f:4")).toEqual([["No Labels", [2]], ["Red", [1]], ["Green", [1]]]);
  });

  test("checkbox", () => {
    expect(summary("f:6")).toEqual([["No Done", [2]], ["Done", [1]]]);
  });

  test("an unusable group falls back to status", () => {
    expect(boardGroupRef(columns, null)).toBe("status");
    expect(boardGroupRef(columns, "f:1")).toBe("status");
    expect(boardGroupRef(columns, "f:3")).toBe("f:3");
    expect(groupRows(rows, columns, "f:99")).toHaveLength(4);
  });

  test("dropping a card gives the new stored value", () => {
    const column = columns.find((item) => item.ref === "f:4")!;
    expect(groupDropValue(rows[0], column, "1", "2")).toBe("[2]");
    expect(groupDropValue(rows[0], column, "2", "")).toBeNull();
    expect(groupDropValue(rows[1], column, "", "1")).toBe("[1]");
    const select = columns.find((item) => item.ref === "f:3")!;
    expect(groupDropValue(rows[0], select, "2", "1")).toBe("1");
    expect(groupDropValue(rows[0], select, "2", "")).toBeNull();
  });
});
