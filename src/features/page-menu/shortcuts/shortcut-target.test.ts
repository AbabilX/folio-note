import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { shortcutTarget } from "./shortcut-target";

const node = (id: number, kind: TreeNode["kind"]) => ({ id, kind, title: `n${id}` }) as TreeNode;
const nodes = [node(1, "page"), node(2, "folder")];

describe("which tree item a page shortcut acts on", () => {
  test("rename acts on the item last picked in the sidebar, even a folder", () => {
    expect(shortcutTarget(nodes, { selectedId: 1, targetId: 2 }, "rename")?.id).toBe(2);
  });

  test("rename falls back to the open page", () => {
    expect(shortcutTarget(nodes, { selectedId: 1, targetId: null }, "rename")?.id).toBe(1);
  });

  test("other shortcuts keep acting on the open page", () => {
    expect(shortcutTarget(nodes, { selectedId: 1, targetId: 2 }, "duplicate")?.id).toBe(1);
  });

  test("nothing picked means nothing to act on", () => {
    expect(shortcutTarget(nodes, { selectedId: null, targetId: null }, "rename")).toBeUndefined();
  });
});
