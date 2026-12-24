import { expect, test } from "bun:test";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { linkableDatabases } from "./linkable-databases";

const nodes = [
  makeNode(1, null, 0, { updated_at: 1 }),
  makeNode(2, null, 1, { updated_at: 5 }),
  makeNode(3, null, 2, { updated_at: 9, trashed_at: 4 }),
  makeNode(4, null, 3, { updated_at: 7 }),
  makeNode(5, 4, 0),
];
const ids = (pageId: number) => linkableDatabases(nodes, new Set([1, 2, 3, 4]), pageId).map((node) => node.id);

test("lists live databases, the newest edited first", () => {
  expect(ids(99)).toEqual([4, 2, 1]);
});

test("leaves out the page itself and the database around it", () => {
  expect(ids(2)).toEqual([4, 1]);
  expect(ids(5)).toEqual([2, 1]);
});
