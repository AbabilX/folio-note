import { describe, expect, test } from "bun:test";
import { TAG_COLORS, tagColor } from "./tag-color";

describe("tagColor", () => {
  test("gives one tag the same colour every time", () => {
    expect(tagColor("কাজ")).toBe(tagColor("কাজ"));
    expect(TAG_COLORS).toContain(tagColor("কাজ"));
  });

  test("ignores letter case", () => {
    expect(tagColor("Launch")).toBe(tagColor("launch"));
  });

  test("treats both ways of writing a Bangla letter as one tag", () => {
    expect(tagColor("প\u09DCা")).toBe(tagColor("প\u09A1\u09BCা"));
  });

  test("uses every colour across many tags", () => {
    const used = new Set(Array.from({ length: 200 }, (_, index) => tagColor(`tag ${index}`)));
    expect(used.size).toBe(TAG_COLORS.length);
  });

  test("handles an empty tag and emoji", () => {
    expect(TAG_COLORS).toContain(tagColor(""));
    expect(TAG_COLORS).toContain(tagColor("🚀".repeat(40)));
  });
});
