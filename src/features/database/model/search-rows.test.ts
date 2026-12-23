import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { searchRows } from "./search-rows";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const rows = [makeRow(1, "Milk"), makeRow(2, "বড় দোকান"), makeRow(3, "Bread", { values: { 3: "1" } })];
const found = (query: string) => searchRows(rows, columns, query).map((row) => row.node.id);

describe("searchRows", () => {
  test("looks at the title and at shown values, without letter case", () => {
    expect(found("mIL")).toEqual([1]);
    expect(found("high")).toEqual([3]);
  });

  test("finds Bangla typed in another way", () => {
    expect(found("বড\u09bc")).toEqual([2]);
  });

  test("an empty search keeps the same list", () => {
    expect(searchRows(rows, columns, "  ")).toBe(rows);
  });
});
