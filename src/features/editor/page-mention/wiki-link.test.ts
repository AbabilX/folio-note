import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { findPageByTitle, splitWikiLinks, trailingWikiTitle } from "./wiki-link";

function makePage(id: number, title: string, updatedAt = id, kind: TreeNode["kind"] = "page"): TreeNode {
  return {
    id, space_id: 1, parent_id: null, kind, title, icon: "", position: id, attachment_id: null,
    updated_at: updatedAt, favorite_at: null, trashed_at: null, locked: false, layout: "",
  };
}

const nodes = [
  makePage(1, "Project plan"),
  makePage(2, "Groceries"),
  makePage(3, "Folder", 3, "folder"),
  { ...makePage(4, "Old idea"), trashed_at: 9 },
  makePage(5, "project plan", 50),
];

describe("findPageByTitle", () => {
  test("matches a title exactly, ignoring case and outer spaces", () => {
    expect(findPageByTitle(nodes, "  Groceries ")?.id).toBe(2);
  });

  test("does not match part of a title", () => {
    expect(findPageByTitle(nodes, "Project")).toBeNull();
  });

  test("ignores folders and trashed pages", () => {
    expect(findPageByTitle(nodes, "Folder")).toBeNull();
    expect(findPageByTitle(nodes, "Old idea")).toBeNull();
  });

  test("with two equal titles the newest page wins", () => {
    expect(findPageByTitle(nodes, "Project plan")?.id).toBe(5);
  });

  test("an empty title finds nothing", () => {
    expect(findPageByTitle(nodes, "  ")).toBeNull();
  });
});

describe("splitWikiLinks", () => {
  test("turns a closed [[title]] into a page part", () => {
    const parts = splitWikiLinks("See [[Groceries]] today", nodes);
    expect(parts.map((part) => part.kind)).toEqual(["text", "page", "text"]);
    expect(parts[1]).toMatchObject({ kind: "page", page: { id: 2 } });
  });

  test("leaves an unknown title as plain text", () => {
    expect(splitWikiLinks("See [[Nothing]]", nodes)).toEqual([{ kind: "text", text: "See [[Nothing]]" }]);
  });

  test("handles several links in one line", () => {
    const parts = splitWikiLinks("[[Groceries]][[Project plan]]", nodes);
    expect(parts.map((part) => (part.kind === "page" ? part.page.id : part.text))).toEqual([2, 5]);
  });

  test("an unclosed or nested bracket stays text", () => {
    expect(splitWikiLinks("[[Groceries", nodes)).toEqual([{ kind: "text", text: "[[Groceries" }]);
    expect(splitWikiLinks("[[a [[Groceries]]", nodes).some((part) => part.kind === "page")).toBe(true);
  });

  test("text without brackets is one text part", () => {
    expect(splitWikiLinks("plain", nodes)).toEqual([{ kind: "text", text: "plain" }]);
    expect(splitWikiLinks("", nodes)).toEqual([]);
  });
});

describe("trailingWikiTitle", () => {
  test("finds the title of an open [[title] right before the closing bracket", () => {
    expect(trailingWikiTitle("go to [[Groceries]")).toEqual({ start: 6, title: "Groceries" });
  });

  test("needs both opening brackets", () => {
    expect(trailingWikiTitle("go to [Groceries]")).toBeNull();
  });

  test("ignores a title that spans another bracket", () => {
    expect(trailingWikiTitle("[[a]b]")).toBeNull();
  });

  test("ignores text that does not end right after the title", () => {
    expect(trailingWikiTitle("[[Groceries] more")).toBeNull();
  });
});
