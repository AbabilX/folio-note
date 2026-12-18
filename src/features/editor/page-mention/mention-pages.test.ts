import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { mentionCandidates } from "./mention-pages";

function makeNode(id: number, title: string, kind: TreeNode["kind"] = "page", updatedAt = id): TreeNode {
  return {
    id,
    space_id: 1,
    parent_id: null,
    kind,
    title,
    icon: "",
    position: id,
    attachment_id: null,
    updated_at: updatedAt,
    favorite_at: null,
    trashed_at: null,
    locked: false,
    layout: "",
  };
}

const nodes = [
  makeNode(1, "Project plan", "page", 10),
  makeNode(2, "Projects", "folder"),
  makeNode(3, "Groceries", "page", 30),
  makeNode(4, "Report.pdf", "file"),
  makeNode(5, "Plan B", "page", 20),
  { ...makeNode(6, "Project old"), trashed_at: 5 },
];

describe("mentionCandidates", () => {
  test("an empty query lists pages, newest first", () => {
    expect(mentionCandidates(nodes, "").map((node) => node.id)).toEqual([3, 5, 1]);
  });

  test("only pages are offered, never folders, files or trashed pages", () => {
    expect(mentionCandidates(nodes, "proj").map((node) => node.id)).toEqual([1]);
  });

  test("ranks a title that starts with the query first", () => {
    expect(mentionCandidates(nodes, "plan").map((node) => node.id)).toEqual([5, 1]);
  });

  test("keeps the list short", () => {
    const many = Array.from({ length: 30 }, (_, index) => makeNode(index + 1, `Page ${index}`));
    expect(mentionCandidates(many, "", 8)).toHaveLength(8);
    expect(mentionCandidates(many, "page", 8)).toHaveLength(8);
  });
});
