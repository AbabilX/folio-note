import { describe, expect, test } from "bun:test";
import { menuKey } from "./block-menu-keys";

const press = (key: string, more: Partial<KeyboardEvent> = {}) =>
  ({ key, code: /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : key, keyCode: 0, metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, ...more }) as KeyboardEvent;

describe("keys inside the block menu", () => {
  test("arrows and Tab walk through the rows and colours", () => {
    expect(["ArrowDown", "ArrowRight", "Tab"].map((key) => menuKey(press(key), true, true))).toEqual(["next", "next", "next"]);
    expect([press("ArrowUp"), press("ArrowLeft"), press("Tab", { shiftKey: true })].map((event) => menuKey(event, true, true))).toEqual(["previous", "previous", "previous"]);
  });

  test("Escape closes, Enter is left to the focused row", () => {
    expect(menuKey(press("Escape"), true, true)).toBe("close");
    expect(menuKey(press("Enter"), true, true)).toBeNull();
  });

  test("the shortcuts shown on the rows work", () => {
    expect(menuKey(press("d", { metaKey: true }), true, true)).toBe("duplicate");
    expect(menuKey(press("ArrowUp", { metaKey: true, shiftKey: true }), true, true)).toBe("move-up");
    expect(menuKey(press("Backspace"), true, true)).toBe("delete");
  });

  test("a locked page keeps only walking and closing", () => {
    expect(menuKey(press("Backspace"), false, true)).toBeNull();
    expect(menuKey(press("d", { metaKey: true }), false, true)).toBeNull();
    expect(menuKey(press("Escape"), false, true)).toBe("close");
  });
});
