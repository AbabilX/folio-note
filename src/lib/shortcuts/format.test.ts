import { describe, expect, test } from "bun:test";
import { formatComboParts, formatComboText } from "./format";

describe("formatCombo", () => {
  test("mac symbols", () => {
    expect(formatComboParts("Mod+Shift+P", true)).toEqual(["⌘", "⇧", "P"]);
    expect(formatComboParts("Mod+Alt+L", true)).toEqual(["⌘", "⌥", "L"]);
    expect(formatComboParts("Mod+Shift+Enter", true)).toEqual(["⌘", "⇧", "↵"]);
    expect(formatComboParts("Ctrl+K", true)).toEqual(["⌃", "K"]);
    expect(formatComboText("Mod+,", true)).toBe("⌘,");
  });

  test("windows words", () => {
    expect(formatComboParts("Mod+Shift+P", false)).toEqual(["Ctrl", "Shift", "P"]);
    expect(formatComboParts("Mod+Alt+L", false)).toEqual(["Ctrl", "Alt", "L"]);
    expect(formatComboParts("Mod+Shift+Enter", false)).toEqual(["Ctrl", "Shift", "Enter"]);
    expect(formatComboText("Mod+\\", false)).toBe("Ctrl+\\");
  });

  test("arrows and unknown text", () => {
    expect(formatComboParts("Mod+ArrowUp", true)).toEqual(["⌘", "↑"]);
    expect(formatComboParts("nonsense", true)).toEqual([]);
  });
});
