import { describe, expect, test } from "bun:test";
import { listColumns } from "./field-ref";
import { parseViewConfig, serialiseViewConfig } from "./view-config";
import { orderedColumns, setFieldShown, shownColumns } from "./column-visibility";
import { FIELDS } from "./test-fixtures";

const columns = listColumns(FIELDS);
const parse = (value: unknown, kind: "table" | "board" = "table") =>
  parseViewConfig(typeof value === "string" ? value : JSON.stringify(value), columns, kind);

describe("parseViewConfig", () => {
  test("never throws and gives defaults", () => {
    for (const text of ["", "{", "null", "[]", "5", '"x"', '{"filters":5,"sorts":{},"hidden":"a","widths":[]}']) {
      const config = parse(text);
      expect(config).toMatchObject({ group: null, dateField: null, filters: [], sorts: [], match: "all", cardSize: "medium", wrap: false });
    }
  });

  test("keeps good parts and drops damaged or deleted ones", () => {
    const config = parse({
      group: "f:3",
      dateField: "f:5",
      match: "any",
      filters: [
        { id: 1, field: "f:2", op: "gt", value: "5" },
        { id: 2, field: "f:99", op: "gt", value: "5" },
        { id: 3, field: "f:2", op: "contains", value: "5" },
        { id: 4, field: "f:1", op: "is", value: 5 },
        { id: 1, field: "f:1", op: "is", value: "a" },
        null,
      ],
      sorts: [{ field: "title", direction: "desc" }, { field: "f:99", direction: "asc" }, { field: "f:1", direction: "up" }, { field: "title", direction: "asc" }],
      hidden: ["url", "f:99", "title", "url"],
      order: ["f:2", "nope", "title", "f:2"],
      widths: { "f:1": 200, "f:99": 100, "f:2": -5, "f:3": "wide", title: 100000 },
      calculations: { "f:2": "sum", "f:1": "median", "f:99": "count" },
      cardSize: "large",
      wrap: true,
      extra: 1,
    });
    expect(config).toEqual({
      group: "f:3",
      dateField: "f:5",
      match: "any",
      filters: [{ id: 1, field: "f:2", op: "gt", value: "5" }],
      sorts: [{ field: "title", direction: "desc" }],
      hidden: ["url"],
      order: ["f:2", "title"],
      widths: { "f:1": 200, title: 1200 },
      calculations: { "f:2": "sum" },
      cardSize: "large",
      wrap: true,
    });
    expect(parse(serialiseViewConfig(config))).toEqual(config);
  });

  test("group and date field must be a usable kind", () => {
    expect(parse({ group: "f:1", dateField: "f:2" })).toMatchObject({ group: null, dateField: null });
    expect(parse({ group: "status", dateField: "edited" })).toMatchObject({ group: "status", dateField: "edited" });
  });

  test("a new field shows in a table and hides on cards", () => {
    expect(shownColumns(columns, parse({})).length).toBe(columns.length);
    expect(shownColumns(columns, parse({}, "board")).map((column) => column.ref)).toEqual(["title"]);
  });

  test("showing and hiding a field on cards survives a round trip", () => {
    const shown = setFieldShown(parse({}, "board"), columns, "f:2", true);
    const again = parse(serialiseViewConfig(shown), "board");
    expect(shownColumns(columns, again).map((column) => column.ref)).toEqual(["title", "f:2"]);
    const hidden = setFieldShown(again, columns, "f:2", false);
    expect(shownColumns(columns, hidden).map((column) => column.ref)).toEqual(["title"]);
    expect(setFieldShown(hidden, columns, "title", false).hidden).not.toContain("title");
  });

  test("orderedColumns puts the saved order first", () => {
    expect(orderedColumns(columns, parse({ order: ["f:2", "title"] })).slice(0, 3).map((column) => column.ref)).toEqual(["f:2", "title", "status"]);
  });
});
