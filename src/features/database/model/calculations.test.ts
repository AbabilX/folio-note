import { describe, expect, test } from "bun:test";
import { calculate, calculationsFor } from "./calculations";
import { findColumn, listColumns } from "./field-ref";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const cost = findColumn(columns, "f:2")!;
const rows = ["0.1", "0.2", "-1", undefined].map((value, index) => makeRow(index, "", { values: value ? { 2: value } : {} }));

describe("calculate", () => {
  test("counts and number maths", () => {
    expect(calculate("count", rows, cost)).toBe(4);
    expect(calculate("filled", rows, cost)).toBe(3);
    expect(calculate("empty", rows, cost)).toBe(1);
    expect(calculate("percent_filled", rows, cost)).toBe(75);
    expect(calculate("sum", rows, cost)).toBe(-0.7);
    expect(calculate("average", rows, cost)).toBeCloseTo(-0.233333, 5);
    expect(calculate("min", rows, cost)).toBe(-1);
    expect(calculate("max", rows, cost)).toBe(0.2);
  });

  test("nothing to work on", () => {
    expect(calculate("count", [], cost)).toBe(0);
    expect(calculate("percent_filled", [], cost)).toBeNull();
    expect(calculate("sum", [], cost)).toBeNull();
    expect(calculate("sum", rows, findColumn(columns, "title")!)).toBeNull();
  });

  test("large lists do not overflow the stack", () => {
    const many = Array.from({ length: 200000 }, (_, index) => makeRow(index, "", { values: { 2: String(index) } }));
    expect(calculate("max", many, cost)).toBe(199999);
  });

  test("number columns get number calculations", () => {
    expect(calculationsFor("number")).toContain("sum");
    expect(calculationsFor("text")).not.toContain("sum");
  });
});
