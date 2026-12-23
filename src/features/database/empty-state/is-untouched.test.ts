import { expect, test } from "bun:test";
import type { DatabaseSnapshot } from "../../../lib/types";
import { makeField, makeRow } from "../model/test-fixtures";
import { isUntouched } from "./is-untouched";

const fresh: DatabaseSnapshot = {
  node: makeRow(1, "Trips").node,
  fields: [],
  rows: [],
  views: [{ id: 5, database_id: 1, name: "Table", kind: "table", config: "{}", position: 0 }],
};

test("only a database nobody shaped yet offers a quick start", () => {
  expect(isUntouched(fresh)).toBe(true);
  expect(isUntouched({ ...fresh, fields: [makeField(1, "text")] })).toBe(false);
  expect(isUntouched({ ...fresh, rows: [makeRow(2, "A")] })).toBe(false);
  expect(isUntouched({ ...fresh, views: [{ ...fresh.views[0], config: '{"wrap":true}' }] })).toBe(false);
  expect(isUntouched({ ...fresh, views: [] })).toBe(false);
});
