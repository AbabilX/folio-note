import { describe, expect, test } from "bun:test";
import { closesOutline } from "./outline-escape";

describe("closing the outline from the keyboard", () => {
  test("Escape closes it", () => {
    expect(closesOutline({ key: "Escape", defaultPrevented: false })).toBe(true);
  });

  test("an Escape another menu already used does not", () => {
    expect(closesOutline({ key: "Escape", defaultPrevented: true })).toBe(false);
  });

  test("other keys do not", () => {
    expect(closesOutline({ key: "Enter", defaultPrevented: false })).toBe(false);
  });
});
