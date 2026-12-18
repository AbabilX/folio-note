import { describe, expect, test } from "bun:test";
import { layoutShortcut } from "./layout-shortcut";

const key = (k: string, extra: Partial<KeyboardEvent> = {}) =>
  ({ key: k, metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, ...extra }) as KeyboardEvent;

describe("layoutShortcut", () => {
  test("cmd+b toggles the left sidebar", () => {
    expect(layoutShortcut(key("b"))).toBe("left");
    expect(layoutShortcut(key("B"))).toBe("left");
  });

  test("cmd+l toggles the agent panel", () => {
    expect(layoutShortcut(key("l"))).toBe("right");
  });

  test("ctrl works on windows and linux", () => {
    expect(layoutShortcut(key("b", { metaKey: false, ctrlKey: true }))).toBe("left");
  });

  test("ignores other keys and extra modifiers", () => {
    expect(layoutShortcut(key("k"))).toBe(null);
    expect(layoutShortcut(key("b", { shiftKey: true }))).toBe(null);
    expect(layoutShortcut(key("b", { altKey: true }))).toBe(null);
    expect(layoutShortcut(key("b", { metaKey: false }))).toBe(null);
  });
});
