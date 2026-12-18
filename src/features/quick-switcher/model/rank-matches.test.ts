import { describe, expect, test } from "bun:test";
import { rankMatches } from "./rank-matches";
import { node } from "./test-nodes";

const nodes = [
  node(1, null, "folder", "Work"),
  node(2, 1, "page", "Weekly plan", { updated_at: 5 }),
  node(3, 1, "page", "Plan for later", { updated_at: 9 }),
  node(4, null, "page", "Diary"),
  node(5, null, "file", "planet.png"),
  node(6, null, "page", "Old plan", { trashed_at: 1 }),
  node(7, null, "page", "Project launch"),
];

const titles = (query: string) => rankMatches(nodes, query).map((item) => item.node.title);

describe("rankMatches", () => {
  test("returns nothing for an empty query", () => {
    expect(titles("  ")).toEqual([]);
  });

  test("puts prefix matches before word starts before other matches", () => {
    expect(titles("plan")).toEqual(["Plan for later", "planet.png", "Weekly plan", "Project launch"]);
  });

  test("skips trashed items", () => {
    expect(titles("old")).toEqual([]);
  });

  test("is case insensitive and matches letters in order", () => {
    expect(titles("DRY")).toEqual(["Diary"]);
    expect(titles("pjl")).toEqual(["Project launch"]);
  });

  test("fills in the parent path", () => {
    expect(rankMatches(nodes, "weekly")[0].path).toBe("Work");
  });

  test("respects the limit", () => {
    expect(rankMatches(nodes, "p", 2)).toHaveLength(2);
  });
});
