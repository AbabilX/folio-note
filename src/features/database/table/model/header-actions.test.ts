import { describe, expect, test } from "bun:test";
import { findColumn, listColumns, type FieldRef } from "../../model/field-ref";
import { FIELDS } from "../../model/test-fixtures";
import { headerActions } from "./header-actions";

const columns = listColumns(FIELDS);
const ids = (ref: FieldRef, index: number, locked = false) => headerActions(findColumn(columns, ref)!, { index, count: 5, locked }).map(({ id }) => id);

describe("headerActions", () => {
  test("a custom choice field can do everything", () => {
    expect(ids("f:3", 2)).toEqual(["options", "sort-asc", "sort-desc", "filter", "move-left", "move-right", "hide", "delete"]);
  });

  test("the title stays, in place and shown", () => {
    expect(ids("title", 0)).toEqual(["sort-asc", "sort-desc", "filter"]);
  });

  test("a built-in field can be hidden but not deleted", () => {
    expect(ids("status", 1)).toEqual(["sort-asc", "sort-desc", "filter", "move-right", "hide"]);
    expect(ids("f:1", 4)).toEqual(["sort-asc", "sort-desc", "filter", "move-left", "hide", "delete"]);
  });

  test("a locked database offers nothing that changes it", () => {
    expect(ids("f:3", 2, true)).toEqual([]);
  });
});
