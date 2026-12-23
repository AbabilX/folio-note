import { expect, test } from "bun:test";
import { makeRow } from "../model/test-fixtures";
import { rowPagesKey } from "./use-row-page-changes";

const nodes = [makeRow(10, "One").node, makeRow(11, "Two").node, { ...makeRow(12, "Elsewhere").node, parent_id: 7 }];

test("only a change to a row page changes the key", () => {
  const key = rowPagesKey(nodes, 1);
  expect(rowPagesKey(nodes.map((node) => ({ ...node, updated_at: 1 })), 1)).toBe(key);
  expect(rowPagesKey(nodes.map((node) => (node.id === 12 ? { ...node, title: "New" } : node)), 1)).toBe(key);
  expect(rowPagesKey(nodes.map((node) => (node.id === 10 ? { ...node, title: "New" } : node)), 1)).not.toBe(key);
  expect(rowPagesKey(nodes.map((node) => (node.id === 10 ? { ...node, locked: true } : node)), 1)).not.toBe(key);
  expect(rowPagesKey(nodes.slice(1), 1)).not.toBe(key);
});
