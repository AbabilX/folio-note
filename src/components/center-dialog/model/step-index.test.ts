import { describe, expect, test } from "bun:test";
import { stepIndex } from "./step-index";

describe("stepIndex", () => {
  test("moves down and up by one", () => {
    expect(stepIndex(1, 1, 4)).toBe(2);
    expect(stepIndex(2, -1, 4)).toBe(1);
  });

  test("stops at both ends", () => {
    expect(stepIndex(3, 1, 4)).toBe(3);
    expect(stepIndex(0, -1, 4)).toBe(0);
  });

  test("starts from the first row when nothing is focused", () => {
    expect(stepIndex(-1, 1, 4)).toBe(0);
  });

  test("an empty list has no index", () => {
    expect(stepIndex(-1, 1, 0)).toBe(-1);
  });
});
