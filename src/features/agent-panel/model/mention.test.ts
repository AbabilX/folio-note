import { describe, expect, test } from "bun:test";
import { findMention, matchingPages, removeMention } from "./mention";

const nodes = [
  { id: 1, title: "Statistics notes", kind: "page" },
  { id: 2, title: "Launch plan", kind: "page" },
  { id: 3, title: "Study", kind: "folder" },
  { id: 4, title: "report.pdf", kind: "file" },
];

describe("mentions", () => {
  test("@ at the start or after a space opens the picker", () => {
    expect(findMention("@sta", 4)).toEqual({ start: 0, query: "sta" });
    expect(findMention("look at @la", 11)).toEqual({ start: 8, query: "la" });
  });

  test("an email or a finished word does not", () => {
    expect(findMention("me@home", 7)).toBeNull();
    expect(findMention("@sta done", 9)).toBeNull();
  });

  test("removing the mention keeps the rest", () => {
    expect(removeMention("look at @la now", { start: 8, query: "la" })).toBe("look at  now");
  });

  test("matching lists pages and files, never folders, case-insensitive", () => {
    expect(matchingPages(nodes, "S").map((node) => node.id)).toEqual([1]);
    expect(matchingPages(nodes, "").map((node) => node.id)).toEqual([1, 2, 4]);
  });
});
