import { describe, expect, test } from "bun:test";
import { spaceTintColor } from "./space-tint";

describe("space-tint", () => {
  test("assigns stable distinct hues for early space indices and wraps safely", () => {
    const first = spaceTintColor(0);
    const second = spaceTintColor(1);
    const wrapped = spaceTintColor(8);
    expect(first).not.toBe(second);
    expect(wrapped).toBe(first);
    expect(spaceTintColor(-3)).toMatch(/^#[0-9a-f]{6}$/i);
  });
});
