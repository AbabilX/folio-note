import { describe, expect, test } from "bun:test";
import { tooLargeToCompare } from "./diff-size";
import { versionDiff } from "./version-diff";

const paragraph = (value: string) => ({ type: "paragraph", content: [{ type: "text", text: value }] });
const page = (count: number, word: string) => ({
  type: "doc",
  content: Array.from({ length: count }, (_, index) => paragraph(`line ${index} has a few words about ${word} and more`)),
});

describe("tooLargeToCompare", () => {
  test("2000 blocks are compared, more are not", () => {
    expect(tooLargeToCompare(page(2000, "a"), page(2000, "b"))).toBe(false);
    expect(tooLargeToCompare(page(2001, "a"), page(1, "b"))).toBe(true);
    expect(tooLargeToCompare(page(1, "a"), page(2001, "b"))).toBe(true);
  });

  test("blocks inside lists count too", () => {
    const list = { type: "doc", content: [{ type: "bulletList", content: page(2001, "a").content.map((line) => ({ type: "listItem", content: [line] })) }] };
    expect(tooLargeToCompare(list, list)).toBe(true);
  });

  test("a huge text is left alone", () => {
    const huge = { type: "doc", content: [paragraph("word ".repeat(80_000))] };
    expect(tooLargeToCompare(huge, huge)).toBe(true);
  });

  test("the worst 2000 block compare stays quick", () => {
    const started = performance.now();
    const edited = versionDiff(page(2000, "cats"), page(2000, "dogs"));
    const rewritten = versionDiff(page(2000, "cats"), { type: "doc", content: page(2000, "x").content.map((_, index) => paragraph(`z${index}`)) });
    const taken = performance.now() - started;
    console.info(`2000 block compare, edited and rewritten: ${Math.round(taken)} ms`);
    expect(edited.marks).toHaveLength(2000);
    expect(rewritten.marks).toHaveLength(4000);
    expect(taken).toBeLessThan(3000);
  });
});
