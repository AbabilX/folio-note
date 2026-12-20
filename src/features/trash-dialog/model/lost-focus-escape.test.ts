import { describe, expect, test } from "bun:test";
import { isEscapeWithLostFocus } from "./lost-focus-escape";

const body = { id: "body" };
const button = { id: "button" };

describe("Escape after the focused row went away", () => {
  test("closes when focus fell back to the page body", () => {
    expect(isEscapeWithLostFocus("Escape", body, body)).toBe(true);
    expect(isEscapeWithLostFocus("Escape", null, body)).toBe(true);
  });

  test("leaves it to the dialog when focus is still on a control", () => {
    expect(isEscapeWithLostFocus("Escape", button, body)).toBe(false);
  });

  test("ignores other keys", () => {
    expect(isEscapeWithLostFocus("Enter", body, body)).toBe(false);
  });
});
