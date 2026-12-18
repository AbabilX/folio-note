import { describe, expect, test } from "bun:test";
import { isFolioHref, mentionHref, pageIdFromMentionHref } from "./mention-href";

describe("mention href", () => {
  test("builds a folio page link", () => {
    expect(mentionHref(42)).toBe("folio://page/42");
  });

  test("reads the page id back", () => {
    expect(pageIdFromMentionHref("folio://page/42")).toBe(42);
  });

  test("rejects anything that is not a positive whole number", () => {
    const bad = [
      "folio://page/",
      "folio://page/0",
      "folio://page/007",
      "folio://page/-3",
      "folio://page/4.2",
      "folio://page/abc",
      "folio://page/42/extra",
      "folio://page/42?x=1",
      "folio://page/ 42",
      "folio://page/99999999999999999999",
      "FOLIO://page/42",
      "https://page/42",
      "folio://folder/42",
    ];
    for (const href of bad) expect(pageIdFromMentionHref(href)).toBeNull();
  });

  test("still reads links saved under the old cairn name", () => {
    expect(pageIdFromMentionHref("cairn://page/42")).toBe(42);
    expect(pageIdFromMentionHref("cairn://page/007")).toBeNull();
    expect(pageIdFromMentionHref("cairn://page/42/extra")).toBeNull();
    expect(pageIdFromMentionHref("xcairn://page/42")).toBeNull();
    expect(isFolioHref("cairn://page/42")).toBe(true);
    expect(isFolioHref("folio://page/42")).toBe(true);
    expect(isFolioHref("https://folio.example")).toBe(false);
  });

  test("tells folio links apart from other links", () => {
    expect(pageIdFromMentionHref("https://example.com")).toBeNull();
  });
});
