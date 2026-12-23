import { expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { FIELDS, makeRow } from "./test-fixtures";
import { parseViewConfig } from "./view-config";
import { knownTags, viewRows } from "./view-rows";

const columns = listColumns(FIELDS);
const rows = [makeRow(1, "Milk", { status: "todo", tags: ["b"] }), makeRow(2, "Apples", { status: "todo", tags: ["a", "b"] }), makeRow(3, "Bread", { status: "done" })];

test("filters, sorts and searches the shown values", () => {
  const stored = { filters: [{ id: 1, field: "status", op: "is", value: "todo" }], sorts: [{ field: "title", direction: "asc" }], hidden: ["tags"] };
  const config = parseViewConfig(JSON.stringify(stored), columns, "table");
  const context = { today: "2026-12-24", weekStart: 1 };
  const found = (query: string) => viewRows(rows, config, columns, context, query).map((row) => row.node.title);
  expect(found("")).toEqual(["Apples", "Milk"]);
  expect(found("mil")).toEqual(["Milk"]);
  expect(found("b")).toEqual([]);
});

test("known tags are there once, in order", () => {
  expect(knownTags(rows)).toEqual(["a", "b"]);
});
