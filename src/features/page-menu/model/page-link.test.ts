import { describe, expect, test } from "bun:test";
import { pageIdFromLink, pageLink } from "./page-link";

describe("page links", () => {
  test("a page link carries the page id", () => {
    expect(pageLink(42)).toBe("folio://page/42");
    expect(pageIdFromLink("folio://page/42")).toBe(42);
  });

  test("old cairn page links still carry the page id", () => {
    expect(pageIdFromLink("cairn://page/42")).toBe(42);
    expect(pageIdFromLink("cairn://page/abc")).toBeNull();
  });

  test("other links are not page links", () => {
    expect(pageIdFromLink("https://example.com")).toBeNull();
    expect(pageIdFromLink("folio://page/abc")).toBeNull();
    expect(pageIdFromLink("folio://page/")).toBeNull();
  });
});
