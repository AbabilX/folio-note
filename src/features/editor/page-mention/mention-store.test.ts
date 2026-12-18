import { beforeEach, describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { useMentionStore } from "./mention-store";

const pages = [{ id: 1, title: "A" }, { id: 2, title: "B" }] as TreeNode[];

describe("mention menu store", () => {
  let chosen: TreeNode | null = null;

  beforeEach(() => {
    chosen = null;
    useMentionStore.getState().show(pages, null, (page) => (chosen = page), "editor");
  });

  test("arrow keys move the highlight and wrap around", () => {
    const store = useMentionStore.getState();
    expect(store.handleKey("ArrowUp")).toBe(true);
    expect(useMentionStore.getState().selected).toBe(1);
    useMentionStore.getState().handleKey("ArrowDown");
    expect(useMentionStore.getState().selected).toBe(0);
  });

  test("Enter picks the highlighted page", () => {
    useMentionStore.getState().handleKey("ArrowDown");
    expect(useMentionStore.getState().handleKey("Enter")).toBe(true);
    expect(chosen?.id).toBe(2);
  });

  test("other keys pass through to the editor", () => {
    expect(useMentionStore.getState().handleKey("a")).toBe(false);
  });

  test("a closed menu ignores keys", () => {
    useMentionStore.getState().hide();
    expect(useMentionStore.getState().handleKey("Enter")).toBe(false);
  });
});
