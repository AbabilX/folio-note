import { describe, expect, test } from "bun:test";
import { nextLookIndex } from "./picker-keys";

describe("moving inside the look picker", () => {
  test("arrows move by one or by a row of four and wrap", () => {
    expect(nextLookIndex(0, "ArrowRight", 8)).toBe(1);
    expect(nextLookIndex(0, "ArrowLeft", 8)).toBe(7);
    expect(nextLookIndex(6, "ArrowDown", 8)).toBe(2);
    expect(nextLookIndex(1, "ArrowUp", 8)).toBe(5);
    expect(nextLookIndex(3, "Home", 8)).toBe(0);
    expect(nextLookIndex(3, "End", 8)).toBe(7);
  });

  test("other keys are left alone", () => {
    expect(nextLookIndex(0, "a", 8)).toBeNull();
  });
});
