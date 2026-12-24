import { describe, expect, test } from "bun:test";
import { headingAt } from "./slash-groups";
import { SLASH_ITEMS, filterSlashItems, keepsSlashMenuOpen } from "./slash-items";

describe("filterSlashItems", () => {
  test("empty query returns every item", () => {
    expect(filterSlashItems("")).toEqual(SLASH_ITEMS);
  });

  test("matches title case-insensitively", () => {
    const ids = filterSlashItems("HEAD").map((item) => item.id);
    expect(ids).toEqual(["heading1", "heading2", "heading3"]);
  });

  test("matches keywords", () => {
    const ids = filterSlashItems("todo").map((item) => item.id);
    expect(ids).toContain("todo");
  });

  test("matches pdf and excel through the file item", () => {
    expect(filterSlashItems("pdf").map((item) => item.id)).toContain("file");
    expect(filterSlashItems("excel").map((item) => item.id)).toContain("file");
  });

  test("ignores surrounding spaces", () => {
    expect(filterSlashItems("  quote ").map((item) => item.id)).toEqual(["quote"]);
  });

  test("returns nothing for an unknown word", () => {
    expect(filterSlashItems("zzzz")).toEqual([]);
  });

  test("titles that start with the query come first", () => {
    const ids = filterSlashItems("t").map((item) => item.id);
    expect(ids.slice(0, 5)).toEqual(["text", "table", "todo", "toggle", "toc"]);
  });

  test("a database view never comes before the plain block of the same name", () => {
    const first = (query: string) => filterSlashItems(query)[0].id;
    expect(["list", "tab", "table", "check"].map(first)).toEqual(["bullet", "table", "table", "todo"]);
    expect(["board", "calendar", "gallery", "table view", "linked"].map(first)).toEqual(["boardView", "calendarView", "galleryView", "tableView", "linkedDatabase"]);
  });

  test("finds pages, links and dates", () => {
    const ids = (query: string) => filterSlashItems(query).map((item) => item.id);
    expect(ids("database")).toEqual(["tableView", "boardView", "calendarView", "galleryView", "listView", "linkedDatabase"]);
    expect(ids("page")[0]).toBe("page");
    expect(ids("link")[0]).toBe("linkToPage");
    expect(ids("today")).toEqual(["dateToday"]);
    expect(ids("date")).toEqual(["dateToday", "pickDate"]);
  });

  test("finds the table of contents by name and short words", () => {
    expect(filterSlashItems("toc").map((item) => item.id)).toContain("toc");
    expect(filterSlashItems("contents").map((item) => item.id)).toContain("toc");
    expect(filterSlashItems("outline").map((item) => item.id)).toContain("toc");
  });

  test("finds the new blocks by their common names", () => {
    expect(filterSlashItems("toggle").map((item) => item.id)).toContain("toggle");
    expect(filterSlashItems("latex").map((item) => item.id)).toEqual(["mathBlock", "mathInline"]);
    expect(filterSlashItems("mermaid").map((item) => item.id)).toEqual(["mermaid"]);
    expect(filterSlashItems("columns").map((item) => item.id)).toEqual(["columns2", "columns3"]);
  });

  test("offers info, warning and success callouts", () => {
    expect(filterSlashItems("callout").map((item) => item.id)).toEqual(["callout", "calloutInfo", "calloutWarning", "calloutSuccess"]);
    expect(filterSlashItems("warning").map((item) => item.id)).toEqual(["calloutWarning"]);
  });

  test("matches queries with several words", () => {
    expect(filterSlashItems("math eq").map((item) => item.id)).toEqual(["mathBlock"]);
    expect(filterSlashItems("2 col").map((item) => item.id)).toEqual(["columns2"]);
    expect(filterSlashItems("heading   2").map((item) => item.id)).toEqual(["heading2"]);
  });
});

describe("groups", () => {
  test("every item stands under one heading, in the order of the menu", () => {
    const headings = SLASH_ITEMS.map((_item, index) => headingAt(SLASH_ITEMS, index)).filter(Boolean);
    expect(headings).toEqual(["Basic", "Lists", "Media", "Database", "Layout", "Advanced"]);
    expect(new Set(SLASH_ITEMS.map((item) => item.id)).size).toBe(SLASH_ITEMS.length);
  });
});

describe("keepsSlashMenuOpen", () => {
  test("stays open while a single word is typed, even with no match", () => {
    expect(keepsSlashMenuOpen("zzz")).toBe(true);
  });

  test("stays open for a multi-word query that still matches", () => {
    expect(keepsSlashMenuOpen("math eq")).toBe(true);
  });

  test("closes once a query with a space matches nothing", () => {
    expect(keepsSlashMenuOpen("and then")).toBe(false);
  });
});
