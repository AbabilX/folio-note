import { describe, expect, test } from "bun:test";
import { oneLineTitle, shownTitle, shouldFocusTitle } from "./blank-title";

describe("a new page's title", () => {
  test("the stored stand-in 'Untitled' shows as an empty title", () => {
    expect(shownTitle("Untitled")).toBe("");
    expect(shownTitle("")).toBe("");
    expect(shownTitle(undefined)).toBe("");
  });

  test("a real title shows as typed", () => {
    expect(shownTitle("Untitled draft")).toBe("Untitled draft");
    expect(shownTitle("Groceries")).toBe("Groceries");
  });

  test("an empty, unlocked title takes the focus when no other field is being typed in", () => {
    expect(shouldFocusTitle("", false, false)).toBe(true);
  });

  test("never steals focus, never focuses a locked page or a named page", () => {
    expect(shouldFocusTitle("", false, true)).toBe(false);
    expect(shouldFocusTitle("", true, false)).toBe(false);
    expect(shouldFocusTitle("Groceries", false, false)).toBe(false);
  });
});

describe("line breaks in a title", () => {
  test("become one space, so the words stay apart", () => {
    expect(oneLineTitle("Meeting notes\nsecond line")).toBe("Meeting notes second line");
    expect(oneLineTitle("one \r\n\r\n  two")).toBe("one two");
    expect(oneLineTitle("সভার নোট\u2028দ্বিতীয় লাইন")).toBe("সভার নোট দ্বিতীয় লাইন");
  });

  test("a title without line breaks is not touched, also not its spaces", () => {
    expect(oneLineTitle("two  spaces ")).toBe("two  spaces ");
    expect(oneLineTitle("")).toBe("");
  });
});
