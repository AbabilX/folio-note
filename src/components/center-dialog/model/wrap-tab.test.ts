import { describe, expect, test } from "bun:test";
import { wrapTab } from "./wrap-tab";

describe("wrapTab", () => {
  test("Tab on the last control goes back to the first", () => {
    expect(wrapTab(2, 3, false)).toBe(0);
  });

  test("Shift+Tab on the first control goes to the last", () => {
    expect(wrapTab(0, 3, true)).toBe(2);
  });

  test("a Tab in the middle is left to the browser", () => {
    expect(wrapTab(1, 3, false)).toBeNull();
    expect(wrapTab(1, 3, true)).toBeNull();
  });

  test("focus outside every control goes to the first one", () => {
    expect(wrapTab(-1, 3, false)).toBe(0);
  });

  test("no controls means nothing to do", () => {
    expect(wrapTab(-1, 0, false)).toBeNull();
  });
});
