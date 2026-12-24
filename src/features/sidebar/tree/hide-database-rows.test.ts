import { describe, expect, test } from "bun:test";
import { withoutDatabaseRows } from "./hide-database-rows";
import { makeNode } from "./test-nodes";

const nodes = [
  makeNode(1, null, 0),
  makeNode(2, null, 1, { title: "Database" }),
  makeNode(3, 2, 0, { title: "Row" }),
  makeNode(4, 3, 0, { title: "Page in a row" }),
  makeNode(5, 2, 1, { kind: "folder" }),
  makeNode(6, 5, 0),
  makeNode(7, 4, 0, { kind: "file" }),
];
const shown = (databaseIds: number[]) => withoutDatabaseRows(nodes, new Set(databaseIds)).map((node) => node.id);

describe("withoutDatabaseRows", () => {
  test("hides the rows of a database and all that is inside them", () => {
    expect(shown([2])).toEqual([1, 2, 5, 6]);
  });

  test("a database inside a row stays hidden with it", () => {
    expect(shown([2, 3])).toEqual([1, 2, 5, 6]);
  });

  test("changes nothing without a database", () => {
    expect(withoutDatabaseRows(nodes, new Set())).toBe(nodes);
    expect(shown([1])).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  test("a broken loop of parents ends", () => {
    const loop = [makeNode(1, 2, 0), makeNode(2, 1, 0)];
    expect(withoutDatabaseRows(loop, new Set([9]))).toHaveLength(2);
  });
});
