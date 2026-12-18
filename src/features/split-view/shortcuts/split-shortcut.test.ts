import { describe, expect, test } from "bun:test";
import { splitShortcut } from "./split-shortcut";

const key = (k: string, extra: Partial<KeyboardEvent> = {}) =>
  ({ key: k, code: "", metaKey: true, ctrlKey: false, shiftKey: false, altKey: false, ...extra }) as KeyboardEvent;

describe("splitShortcut", () => {
  test("cmd+backslash toggles the side pane", () => {
    expect(splitShortcut(key("\\"))).toBe("toggle-side");
    expect(splitShortcut(key("«", { code: "Backslash" }))).toBe("toggle-side");
  });

  test("cmd+w closes the side tab", () => {
    expect(splitShortcut(key("w"))).toBe("close-tab");
    expect(splitShortcut(key("W"))).toBe("close-tab");
  });

  test("ctrl works on windows and linux", () => {
    expect(splitShortcut(key("\\", { metaKey: false, ctrlKey: true }))).toBe("toggle-side");
  });

  test("ignores other keys, missing command and extra modifiers", () => {
    expect(splitShortcut(key("k"))).toBeNull();
    expect(splitShortcut(key("w", { metaKey: false }))).toBeNull();
    expect(splitShortcut(key("w", { shiftKey: true }))).toBeNull();
    expect(splitShortcut(key("\\", { altKey: true }))).toBeNull();
  });
});
