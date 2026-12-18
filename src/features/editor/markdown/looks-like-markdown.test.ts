import { describe, expect, test } from "bun:test";
import { looksLikeMarkdown } from "./looks-like-markdown";

describe("looksLikeMarkdown", () => {
  test("headings", () => expect(looksLikeMarkdown("# Title\nbody")).toBe(true));
  test("lists", () => expect(looksLikeMarkdown("- one\n- two")).toBe(true));
  test("numbered lists", () => expect(looksLikeMarkdown("1. one\n2. two")).toBe(true));
  test("task lists", () => expect(looksLikeMarkdown("- [ ] buy milk")).toBe(true));
  test("quotes", () => expect(looksLikeMarkdown("> wise words")).toBe(true));
  test("code fences", () => expect(looksLikeMarkdown("```js\nlet a\n```")).toBe(true));
  test("bold inline", () => expect(looksLikeMarkdown("this is **bold** text")).toBe(true));
  test("tables", () => expect(looksLikeMarkdown("| a | b |\n| --- | --- |")).toBe(true));
  test("plain sentence is not markdown", () =>
    expect(looksLikeMarkdown("Just a normal sentence.")).toBe(false));
  test("bangla plain text is not markdown", () =>
    expect(looksLikeMarkdown("আমি বাংলায় লিখি")).toBe(false));
  test("a lone star is not markdown", () => expect(looksLikeMarkdown("5 * 3 = 15")).toBe(false));
  test("empty is not markdown", () => expect(looksLikeMarkdown("")).toBe(false));
});
