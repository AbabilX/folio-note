import { describe, expect, test } from "bun:test";
import { pushRecent, recentItems, RECENT_LIMIT } from "./recent-list";
import { node } from "./test-nodes";

describe("pushRecent", () => {
  test("puts the newest id first and drops duplicates", () => {
    expect(pushRecent([1, 2, 3], 3)).toEqual([3, 1, 2]);
  });

  test("keeps only the limit", () => {
    const many = Array.from({ length: RECENT_LIMIT }, (_, index) => index + 10);
    expect(pushRecent(many, 1)).toHaveLength(RECENT_LIMIT);
    expect(pushRecent(many, 1)[0]).toBe(1);
  });
});

describe("recentItems", () => {
  const nodes = [node(1, null, "folder", "Work"), node(2, 1, "page", "Plan"), node(3, null, "page", "Gone", { trashed_at: 4 })];

  test("keeps the order, skips missing and trashed ids", () => {
    const items = recentItems(nodes, [3, 9, 2, 1]);
    expect(items.map((item) => item.node.id)).toEqual([2, 1]);
    expect(items[0].path).toBe("Work");
  });
});
