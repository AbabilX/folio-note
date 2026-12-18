import { describe, expect, test } from "bun:test";
import { isShortcutTarget } from "./shortcut-target";

const base = { visible: true, onlyEditor: false, holdsFocus: false, focusInOtherEditor: false, inSidePane: false, sideFocused: false };

describe("isShortcutTarget", () => {
  test("a hidden editor never answers", () => {
    expect(isShortcutTarget({ ...base, visible: false, holdsFocus: true })).toBe(false);
  });

  test("the only visible editor always answers", () => {
    expect(isShortcutTarget({ ...base, onlyEditor: true, inSidePane: true })).toBe(true);
  });

  test("the editor holding focus answers", () => {
    expect(isShortcutTarget({ ...base, holdsFocus: true, inSidePane: true })).toBe(true);
  });

  test("an editor stays quiet while another one holds focus", () => {
    expect(isShortcutTarget({ ...base, focusInOtherEditor: true })).toBe(false);
  });

  test("with focus elsewhere the editor in the focused pane answers", () => {
    expect(isShortcutTarget({ ...base, inSidePane: true, sideFocused: true })).toBe(true);
    expect(isShortcutTarget({ ...base, inSidePane: false, sideFocused: true })).toBe(false);
    expect(isShortcutTarget({ ...base, inSidePane: false, sideFocused: false })).toBe(true);
  });
});
