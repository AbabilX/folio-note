import { describe, expect, test } from "bun:test";
import type { KeyEventLike } from "./key-event";
import { interpretRecording } from "./recording";

function press(code: string, key: string, mods: Partial<KeyEventLike> = {}): KeyEventLike {
  return { code, key, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...mods };
}

describe("interpretRecording", () => {
  test("escape cancels", () => {
    expect(interpretRecording(press("Escape", "Escape"), true)).toEqual({ kind: "cancel" });
  });

  test("backspace or delete alone clears", () => {
    expect(interpretRecording(press("Backspace", "Backspace"), true)).toEqual({ kind: "clear" });
    expect(interpretRecording(press("Delete", "Delete"), true)).toEqual({ kind: "clear" });
  });

  test("waits while only modifiers are held", () => {
    expect(interpretRecording(press("MetaLeft", "Meta", { metaKey: true }), true)).toEqual({ kind: "wait" });
    expect(interpretRecording(press("ShiftLeft", "Shift", { shiftKey: true }), true)).toEqual({ kind: "wait" });
  });

  test("a plain letter is refused with a reason", () => {
    const result = interpretRecording(press("KeyK", "k"), true);
    expect(result.kind).toBe("invalid");
  });

  test("a full combo is accepted", () => {
    expect(interpretRecording(press("KeyK", "k", { metaKey: true }), true)).toEqual({ kind: "combo", combo: "Mod+K" });
  });

  test("backspace with a modifier is a real combo", () => {
    expect(interpretRecording(press("Backspace", "Backspace", { metaKey: true }), true)).toEqual({ kind: "combo", combo: "Mod+Backspace" });
  });
});
