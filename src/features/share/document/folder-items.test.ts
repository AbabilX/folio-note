import { expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { makeRow } from "../../database/model/test-fixtures";
import { folderContents, folderProblem, leftOutText } from "./folder-items";

const node = (id: number, parent_id: number | null, more: Partial<TreeNode> = {}): TreeNode => ({ ...makeRow(id, `N${id}`).node, parent_id, position: id, ...more });
const contents = (nodes: TreeNode[], databases: number[] = []) => folderContents(nodes, 1, new Set(databases));

test("the items are the pages and files directly in the folder, in sidebar order", () => {
  const found = contents([node(1, null, { kind: "folder" }), node(2, 1, { position: 2 }), node(3, 1, { kind: "file", position: 0 }), node(4, 1, { position: 1 }), node(5, null)]);
  expect(found.items.map((item) => item.id)).toEqual([3, 4, 2]);
  expect(found.leftOut).toEqual([]);
});

test("what is in the Trash is neither sent nor named", () => {
  const found = contents([node(2, 1, { trashed_at: 5 }), node(3, 1), node(4, 3, { trashed_at: 5 }), node(5, 4), node(6, 1, { kind: "folder", trashed_at: 5 })]);
  expect(found.items.map((item) => item.id)).toEqual([3]);
  expect(found.leftOut).toEqual([]);
});

test("folders and pages under pages are left out, by name", () => {
  const found = contents([node(2, 1, { kind: "folder", title: "Old" }), node(9, 2), node(3, 1, { title: "Plan" }), node(4, 3), node(5, 4)]);
  expect(found.items.map((item) => item.id)).toEqual([3]);
  expect(leftOutText(found.leftOut)).toBe("Not sent: the folder “Old”, 2 pages under “Plan”");
});

test("the rows of a database page go as its table, so they are not left out", () => {
  const nodes = [node(2, 1, { title: "Costs" }), node(3, 2), node(4, 3)];
  expect(contents(nodes, [2]).leftOut).toEqual([]);
  expect(leftOutText(contents(nodes).leftOut)).toContain("2 pages under “Costs”");
});

test("a long list of what is left out is cut short, and nameless things have a name", () => {
  const found = contents(Array.from({ length: 8 }, (_, index) => node(index + 2, 1, { kind: "folder", title: index === 0 ? "" : `F${index}` })));
  expect(leftOutText(found.leftOut)).toContain("the folder “Untitled”");
  expect(leftOutText(found.leftOut)).toEndWith("and 3 more");
  expect(leftOutText([])).toBeNull();
});

test("a folder holds 1 to 5 pages and files", () => {
  expect(folderProblem(0)).toBe("folder_empty");
  expect(folderProblem(1)).toBeNull();
  expect(folderProblem(5)).toBeNull();
  expect(folderProblem(6)).toBe("too_many_items");
});
