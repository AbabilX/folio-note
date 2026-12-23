import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { atMenuItems, blocksAtMenu } from "./date-items";

const TODAY = "2026-12-24";
const pages = [{ id: 7, title: "Tomorrowland", kind: "page", trashed_at: null, updated_at: 1 }] as TreeNode[];
const titles = (query: string) => atMenuItems(pages, query, TODAY).map((item) => item.title);

describe("the @ menu with dates", () => {
  test("plain @ shows Today and Tomorrow above the pages", () => {
    expect(titles("")).toEqual(["Today", "Tomorrow", "Tomorrowland"]);
  });

  test("a date word comes before matching pages", () => {
    const items = atMenuItems(pages, "tomorrow", TODAY);
    expect(items.map((item) => item.date)).toEqual(["2026-12-25", undefined]);
  });

  test("other words list pages only", () => {
    expect(titles("land")).toEqual(["Tomorrowland"]);
  });

  test("spaces keep the menu open only for date words", () => {
    expect(blocksAtMenu("tomorrowland", TODAY)).toBe(false);
    expect(blocksAtMenu("next monday", TODAY)).toBe(false);
    expect(blocksAtMenu("today ", TODAY)).toBe(true);
    expect(blocksAtMenu(" today", TODAY)).toBe(true);
    expect(blocksAtMenu("home and more", TODAY)).toBe(true);
  });
});
