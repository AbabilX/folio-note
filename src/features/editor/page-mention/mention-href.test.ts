import { describe, expect, test } from "bun:test";
import { mentionHref, pageIdFromMentionHref } from "./mention-href";

describe("mention href", () => {
  test("builds a cairn page link", () => {
    expect(mentionHref(42)).toBe("cairn://page/42");
  });

  test("reads the page id back", () => {
    expect(pageIdFromMentionHref("cairn://page/42")).toBe(42);
  });

  test("rejects anything that is not a positive whole number", () => {
    const bad = [
      "cairn://page/",
      "cairn://page/0",
      "cairn://page/007",
      "cairn://page/-3",
      "cairn://page/4.2",
      "cairn://page/abc",
      "cairn://page/42/extra",
      "cairn://page/42?x=1",
      "cairn://page/ 42",
      "cairn://page/99999999999999999999",
      "CAIRN://page/42",
      "https://page/42",
      "cairn://folder/42",
    ];
    for (const href of bad) expect(pageIdFromMentionHref(href)).toBeNull();
  });

  test("tells cairn links apart from other links", () => {
    expect(pageIdFromMentionHref("https://example.com")).toBeNull();
  });
});
