import { describe, expect, test } from "bun:test";
import { findMatches, formatMatchCount, lowerKeepingLength, matchNearPosition, stepIndex } from "./find-matches";

describe("lowerKeepingLength", () => {
  test("lowers plain letters", () => {
    expect(lowerKeepingLength("Hello World")).toBe("hello world");
  });

  test("keeps letters whose lower form would change the length", () => {
    expect(lowerKeepingLength("İstanbul")).toBe("İstanbul");
    expect(lowerKeepingLength("İstanbul").length).toBe("İstanbul".length);
  });

  test("leaves Bangla unchanged", () => {
    expect(lowerKeepingLength("আমার সোনার বাংলা")).toBe("আমার সোনার বাংলা");
  });
});

describe("findMatches", () => {
  const blocks = [
    { text: "The cat sat", start: 1 },
    { text: "Cat and cat", start: 20 },
  ];

  test("finds every match with document positions", () => {
    expect(findMatches(blocks, "cat", false)).toEqual([
      { from: 5, to: 8 },
      { from: 20, to: 23 },
      { from: 28, to: 31 },
    ]);
  });

  test("respects case when asked", () => {
    expect(findMatches(blocks, "Cat", true)).toEqual([{ from: 20, to: 23 }]);
  });

  test("empty query finds nothing", () => {
    expect(findMatches(blocks, "", false)).toEqual([]);
  });

  test("matches never overlap", () => {
    expect(findMatches([{ text: "aaaa", start: 0 }], "aa", false)).toEqual([
      { from: 0, to: 2 },
      { from: 2, to: 4 },
    ]);
  });

  test("finds Bangla words", () => {
    const text = "আমি বাংলায় গান গাই, বাংলা";
    const last = text.lastIndexOf("বাংলা");
    expect(findMatches([{ text, start: 1 }], "বাংলা", false)).toEqual([
      { from: 5, to: 10 },
      { from: last + 1, to: last + 6 },
    ]);
  });

  test("does not match across blocks", () => {
    expect(findMatches(blocks, "satCat", false)).toEqual([]);
  });
});

describe("stepIndex", () => {
  test("moves forward and wraps", () => {
    expect(stepIndex(0, 3, 1)).toBe(1);
    expect(stepIndex(2, 3, 1)).toBe(0);
  });

  test("moves back and wraps", () => {
    expect(stepIndex(0, 3, -1)).toBe(2);
  });

  test("no matches stays at -1", () => {
    expect(stepIndex(0, 0, 1)).toBe(-1);
  });
});

describe("matchNearPosition", () => {
  const matches = [
    { from: 5, to: 8 },
    { from: 20, to: 23 },
  ];

  test("picks the first match at or after the position", () => {
    expect(matchNearPosition(matches, 9)).toBe(1);
    expect(matchNearPosition(matches, 5)).toBe(0);
  });

  test("wraps to the first match after the last one", () => {
    expect(matchNearPosition(matches, 40)).toBe(0);
  });

  test("no matches gives -1", () => {
    expect(matchNearPosition([], 3)).toBe(-1);
  });
});

describe("formatMatchCount", () => {
  test("shows place and total", () => {
    expect(formatMatchCount(2, 12)).toBe("3/12");
  });

  test("shows zero when nothing matches", () => {
    expect(formatMatchCount(-1, 0)).toBe("0/0");
  });
});
