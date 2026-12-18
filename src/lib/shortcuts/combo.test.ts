import { describe, expect, test } from "bun:test";
import { comboFromEvent, matchesCombo, normalizeCombo, parseCombo } from "./combo";
import type { KeyEventLike } from "./key-event";

function press(code: string, key: string, mods: Partial<KeyEventLike> = {}): KeyEventLike {
  return { code, key, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...mods };
}

describe("parseCombo", () => {
  test("reads modifiers and key", () => {
    expect(parseCombo("Mod+Shift+P")).toEqual({ mod: true, ctrl: false, alt: false, shift: true, key: "P" });
    expect(parseCombo("Mod+\\")?.key).toBe("\\");
    expect(parseCombo("Mod+,")?.key).toBe(",");
  });

  test("accepts any order and case", () => {
    expect(normalizeCombo("shift+mod+p")).toBe("Mod+Shift+P");
    expect(normalizeCombo("Alt+Mod+L")).toBe("Mod+Alt+L");
  });

  test("rejects unknown keys, empty text and combos with no command modifier", () => {
    expect(parseCombo("")).toBeNull();
    expect(parseCombo("Mod+")).toBeNull();
    expect(parseCombo("Mod+Banana")).toBeNull();
    expect(parseCombo("Mod+Escape")).toBeNull();
    expect(parseCombo("P")).toBeNull();
    expect(parseCombo("Shift+P")).toBeNull();
  });

  test("a function key may stand alone", () => {
    expect(normalizeCombo("F5")).toBe("F5");
  });
});

describe("matchesCombo", () => {
  test("mac uses the command key as Mod", () => {
    expect(matchesCombo(press("KeyK", "k", { metaKey: true }), "Mod+K", true)).toBe(true);
    expect(matchesCombo(press("KeyK", "k", { ctrlKey: true }), "Mod+K", true)).toBe(false);
  });

  test("windows uses ctrl as Mod", () => {
    expect(matchesCombo(press("KeyK", "k", { ctrlKey: true }), "Mod+K", false)).toBe(true);
    expect(matchesCombo(press("KeyK", "k", { metaKey: true }), "Mod+K", false)).toBe(false);
  });

  test("letters match by physical key so other layouts work", () => {
    expect(matchesCombo(press("KeyK", "ক", { metaKey: true }), "Mod+K", true)).toBe(true);
    expect(matchesCombo(press("KeyL", "¬", { metaKey: true, altKey: true }), "Mod+Alt+L", true)).toBe(true);
  });

  test("modifiers must match exactly", () => {
    expect(matchesCombo(press("KeyD", "d", { metaKey: true, shiftKey: true }), "Mod+D", true)).toBe(false);
    expect(matchesCombo(press("KeyD", "d", { metaKey: true }), "Mod+Shift+D", true)).toBe(false);
  });

  test("punctuation and named keys", () => {
    expect(matchesCombo(press("Comma", ",", { metaKey: true }), "Mod+,", true)).toBe(true);
    expect(matchesCombo(press("Backslash", "\\", { ctrlKey: true }), "Mod+\\", false)).toBe(true);
    expect(matchesCombo(press("Enter", "Enter", { metaKey: true, shiftKey: true }), "Mod+Shift+Enter", true)).toBe(true);
  });

  test("a bad combo never matches", () => {
    expect(matchesCombo(press("KeyK", "k", { metaKey: true }), "nonsense", true)).toBe(false);
  });
});

describe("comboFromEvent", () => {
  test("builds the saved text from a key press", () => {
    expect(comboFromEvent(press("KeyP", "P", { metaKey: true, shiftKey: true }), true)).toBe("Mod+Shift+P");
    expect(comboFromEvent(press("KeyL", "¬", { metaKey: true, altKey: true }), true)).toBe("Mod+Alt+L");
    expect(comboFromEvent(press("KeyK", "k", { ctrlKey: true }), false)).toBe("Mod+K");
  });

  test("real control key is its own modifier on mac", () => {
    expect(comboFromEvent(press("KeyK", "k", { ctrlKey: true }), true)).toBe("Ctrl+K");
  });

  test("returns null for a modifier alone, no modifier, or the windows key", () => {
    expect(comboFromEvent(press("MetaLeft", "Meta", { metaKey: true }), true)).toBeNull();
    expect(comboFromEvent(press("KeyK", "k"), true)).toBeNull();
    expect(comboFromEvent(press("KeyK", "k", { metaKey: true }), false)).toBeNull();
  });
});
