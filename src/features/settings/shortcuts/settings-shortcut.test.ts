import { describe, expect, test } from "bun:test";
import { isSettingsShortcut } from "./settings-shortcut";

const key = (k: string, extra: Partial<KeyboardEvent> = {}) =>
  ({ key: k, metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, ...extra }) as KeyboardEvent;

describe("isSettingsShortcut", () => {
  test("cmd+comma opens settings", () => {
    expect(isSettingsShortcut(key(","))).toBe(true);
  });

  test("ctrl works on windows and linux", () => {
    expect(isSettingsShortcut(key(",", { metaKey: false, ctrlKey: true }))).toBe(true);
  });

  test("ignores other keys and extra modifiers", () => {
    expect(isSettingsShortcut(key("."))).toBe(false);
    expect(isSettingsShortcut(key(",", { shiftKey: true }))).toBe(false);
    expect(isSettingsShortcut(key(",", { altKey: true }))).toBe(false);
    expect(isSettingsShortcut(key(",", { metaKey: false }))).toBe(false);
  });
});
