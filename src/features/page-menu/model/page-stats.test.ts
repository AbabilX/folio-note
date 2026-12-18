import { describe, expect, test } from "bun:test";
import { countCharacters, countWords, pageText, statsLabel } from "./page-stats";

const doc = JSON.stringify({
  type: "doc",
  content: [
    { type: "heading", content: [{ type: "text", text: "Plan" }] },
    { type: "paragraph", content: [{ type: "text", text: "Buy " }, { type: "text", text: "milk" }] },
  ],
});

describe("page stats", () => {
  test("reads the text of every block", () => {
    expect(pageText(doc)).toBe("Plan\nBuy milk");
  });

  test("an empty or broken page has no text", () => {
    expect(pageText("")).toBe("");
    expect(pageText("{not json")).toBe("");
  });

  test("counts words split on whitespace", () => {
    expect(countWords("Plan\nBuy milk")).toBe(3);
    expect(countWords("   ")).toBe(0);
  });

  test("counts Bangla words", () => {
    expect(countWords("আমি বাংলায় গান গাই")).toBe(4);
  });

  test("counts characters as people see them, without line breaks", () => {
    expect(countCharacters("ab\ncd")).toBe(4);
    expect(countCharacters("কি")).toBe(1);
  });

  test("label uses singular and plural", () => {
    expect(statsLabel(1, 1)).toBe("1 word, 1 character");
    expect(statsLabel(3, 12)).toBe("3 words, 12 characters");
    expect(statsLabel(258, 1532)).toBe("258 words, 1,532 characters");
  });
});
