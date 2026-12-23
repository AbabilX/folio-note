import { expect, test } from "bun:test";
import { orderedColumns, shownColumns } from "./column-visibility";
import { listColumns } from "./field-ref";
import { reorderFields } from "./reorder-fields";
import { FIELDS } from "./test-fixtures";
import { parseViewConfig } from "./view-config";

const columns = listColumns(FIELDS.slice(0, 2));

test("moves a property in the whole list, hidden ones included, and keeps the title first", () => {
  const config = parseViewConfig('{"hidden":["date"]}', columns, "table");
  const refs = (next = config) => orderedColumns(columns, next).map(({ ref }) => ref);
  expect(refs()).toEqual(["title", "status", "date", "tags", "url", "f:1", "f:2", "edited"]);
  const moved = reorderFields(config, columns, 6, 1);
  expect(refs(moved)).toEqual(["title", "f:2", "status", "date", "tags", "url", "f:1", "edited"]);
  expect(shownColumns(columns, moved).map(({ ref }) => ref)).not.toContain("date");
  expect(refs(reorderFields(config, columns, 3, 0))).toEqual(["title", "tags", "status", "date", "url", "f:1", "f:2", "edited"]);
  expect(reorderFields(config, columns, 0, 2)).toBe(config);
});
