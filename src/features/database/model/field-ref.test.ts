import { describe, expect, test } from "bun:test";
import { fieldRef, listColumns, findColumn } from "./field-ref";
import { readValue, isEmptyValue } from "./read-value";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const read = (row: ReturnType<typeof makeRow>, ref: string) => readValue(row, findColumn(columns, ref)!);

describe("listColumns", () => {
  test("lists built-ins and fields with label, kind and icon", () => {
    expect(columns.map((column) => column.ref)).toEqual(["title", "status", "date", "tags", "url", "f:1", "f:2", "f:3", "f:4", "f:5", "f:6", "f:7", "edited"]);
    expect(findColumn(columns, "f:3")).toMatchObject({ label: "Priority", kind: "select" });
    expect(columns.every((column) => column.label && column.icon)).toBe(true);
    expect(fieldRef(9)).toBe("f:9");
    expect(findColumn(columns, "f:99")).toBeUndefined();
  });

  test("orders fields by position", () => {
    const swapped = listColumns([{ ...FIELDS[1], position: 0 }, { ...FIELDS[0], position: 1 }]);
    expect(swapped.map((column) => column.ref).slice(5, 7)).toEqual(["f:2", "f:1"]);
  });
});

describe("readValue", () => {
  test("reads each kind", () => {
    const row = makeRow(2, "বাংলা", { status: "todo", tags: ["a"], values: { 2: "-12.5", 3: "2", 4: "[2,1]", 6: "1" } });
    expect(read(row, "title")).toEqual({ kind: "text", text: "বাংলা" });
    expect(read(row, "status")).toEqual({ kind: "status", status: "todo" });
    expect(read(row, "tags")).toEqual({ kind: "tags", tags: ["a"] });
    expect(read(row, "f:2")).toEqual({ kind: "number", number: -12.5 });
    expect(read(row, "f:3")).toMatchObject({ kind: "select", option: { name: "Low" } });
    expect(read(row, "f:4")).toMatchObject({ kind: "multi_select", options: [{ name: "Green" }, { name: "Red" }] });
    expect(read(row, "f:6")).toEqual({ kind: "checkbox", checked: true });
    expect(read(row, "edited")).toEqual({ kind: "date", date: "2026-01-15" });
  });

  test("damaged stored values read as empty", () => {
    const row = makeRow(2, "", { values: { 2: "abc", 3: "99", 4: "{bad", 5: "nope" } });
    for (const ref of ["title", "f:1", "f:2", "f:3", "f:4", "f:5", "f:6"]) {
      expect(isEmptyValue(read(row, ref))).toBe(true);
    }
    expect(read(makeRow(3, "", { values: { 4: "[1,1,9,\"2\"]" } }), "f:4")).toMatchObject({ options: [{ id: 1 }] });
    expect(isEmptyValue(read(makeRow(3, "", { values: { 4: "5" } }), "f:4"))).toBe(true);
  });
});
