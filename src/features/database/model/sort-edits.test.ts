import { expect, test } from "bun:test";
import { setSort } from "./sort-edits";
import type { Sort } from "./view-config";

const sorts: Sort[] = [{ field: "status", direction: "asc" }, { field: "f:1", direction: "desc" }];

test("a sort picked from a column is the first one and is there once", () => {
  expect(setSort(sorts, "f:1", "asc")).toEqual([{ field: "f:1", direction: "asc" }, sorts[0]]);
  expect(setSort([], "date", "desc")).toEqual([{ field: "date", direction: "desc" }]);
});
