import { describe, expect, test } from "bun:test";
import { isSwitcherShortcut } from "./switcher-shortcut";

const key = (k: string, extra: Partial<KeyboardEvent> = {}) =>
  ({ key: k, metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, ...extra }) as KeyboardEvent;

describe("isSwitcherShortcut", () => {
  test("cmd+k and ctrl+k open it", () => {
    expect(isSwitcherShortcut(key("k"))).toBe(true);
    expect(isSwitcherShortcut(key("K", { metaKey: false, ctrlKey: true }))).toBe(true);
  });

  test("ignores other keys and extra modifiers", () => {
    expect(isSwitcherShortcut(key("l"))).toBe(false);
    expect(isSwitcherShortcut(key("k", { shiftKey: true }))).toBe(false);
    expect(isSwitcherShortcut(key("k", { altKey: true }))).toBe(false);
    expect(isSwitcherShortcut(key("k", { metaKey: false }))).toBe(false);
  });
});
