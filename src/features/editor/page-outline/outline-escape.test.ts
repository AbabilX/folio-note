import { describe, expect, test } from "bun:test";
import { closesOutline } from "./outline-escape";

describe("closing the outline from the keyboard", () => {
  test("Escape closes it", () => {
    expect(closesOutline({ key: "Escape", isComposing: false })).toBe(true);
  });

  test("Escape closes it even when the editor or a code block already used the key", () => {
    expect(closesOutline({ key: "Escape", isComposing: false, defaultPrevented: true } as never)).toBe(true);
  });

  test("Escape that ends typing with an input method does not", () => {
    expect(closesOutline({ key: "Escape", isComposing: true })).toBe(false);
  });

  test("other keys do not", () => {
    expect(closesOutline({ key: "Enter", isComposing: false })).toBe(false);
  });
});
