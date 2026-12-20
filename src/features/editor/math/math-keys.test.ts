import { describe, expect, test } from "bun:test";
import { closesMathEditor } from "./math-keys";

const key = (name: string, extra: Partial<KeyboardEvent> = {}) => ({ key: name, metaKey: false, ctrlKey: false, ...extra });

describe("keys that finish the math source editor", () => {
  test("Escape closes and keeps what was typed", () => {
    expect(closesMathEditor(key("Escape"), true)).toBe(true);
    expect(closesMathEditor(key("Escape"), false)).toBe(true);
  });

  test("Enter finishes inline math", () => {
    expect(closesMathEditor(key("Enter"), false)).toBe(true);
  });

  test("Enter in block math is a new line, Cmd+Enter finishes", () => {
    expect(closesMathEditor(key("Enter"), true)).toBe(false);
    expect(closesMathEditor(key("Enter", { metaKey: true }), true)).toBe(true);
    expect(closesMathEditor(key("Enter", { ctrlKey: true }), true)).toBe(true);
  });

  test("other keys keep editing", () => {
    expect(closesMathEditor(key("a"), false)).toBe(false);
  });
});
