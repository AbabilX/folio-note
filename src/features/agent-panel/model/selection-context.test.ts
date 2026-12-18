import { describe, expect, test } from "bun:test";
import { contextChipLabel, contextKey, trimExcerpt } from "./selection-context";

describe("trimExcerpt", () => {
  test("trims outer whitespace and returns empty for blank input", () => {
    expect(trimExcerpt("   \n\t  ")).toBe("");
    expect(trimExcerpt("  প্রথম লাইন\nsecond line  ")).toBe("প্রথম লাইন\nsecond line");
  });

  test("caps long excerpts cleanly without splitting surrogate pairs", () => {
    const long = "a".repeat(9000);
    const trimmed = trimExcerpt(long);
    expect(trimmed.endsWith("…")).toBe(true);
    expect(trimmed.length).toBeLessThanOrEqual(8001);

    const emoji = "😀".repeat(5000);
    const trimmedEmoji = trimExcerpt(emoji);
    expect(trimmedEmoji.endsWith("…")).toBe(true);
    const lastBeforeEllipsis = trimmedEmoji.charCodeAt(trimmedEmoji.length - 2);
    expect(lastBeforeEllipsis < 0xd800 || lastBeforeEllipsis > 0xdbff).toBe(true);
  });
});

describe("contextChipLabel", () => {
  test("shows page title for whole-page items", () => {
    expect(contextChipLabel({ id: 4, title: "Inline styles" })).toBe("Inline styles");
    expect(contextChipLabel({ id: 4, title: "" })).toBe("Untitled");
  });

  test("shows compact quoted snippet for selected excerpts", () => {
    expect(contextChipLabel({ id: 4, title: "Inline styles", excerpt: "প্রথম লাইন\nsecond line" })).toBe(
      'Inline styles · "প্রথম লাইন second line"',
    );
    expect(contextChipLabel({ id: 4, title: "Notes", excerpt: "a".repeat(60) })).toBe(`Notes · "${"a".repeat(28)}…"`);
  });
});

describe("contextKey", () => {
  test("whole pages share a page key while distinct excerpts get distinct keys", () => {
    expect(contextKey({ id: 4, title: "Notes" })).toBe("page:4");
    expect(contextKey({ id: 4, title: "Notes", excerpt: "first" })).not.toBe(
      contextKey({ id: 4, title: "Notes", excerpt: "second" }),
    );
    expect(contextKey({ id: 4, title: "Notes", excerpt: "first" })).toBe(
      contextKey({ id: 4, title: "Notes", excerpt: "first" }),
    );
  });
});
