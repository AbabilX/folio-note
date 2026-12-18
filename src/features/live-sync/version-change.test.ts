import { describe, expect, test } from "bun:test";
import { didVersionChange, pollDelay } from "./version-change";

describe("didVersionChange", () => {
  test("the first reading is never a change", () => expect(didVersionChange(null, 7)).toBe(false));
  test("the same number is not a change", () => expect(didVersionChange(7, 7)).toBe(false));
  test("a different number is a change", () => expect(didVersionChange(7, 8)).toBe(true));
});

describe("pollDelay", () => {
  test("polls every second while focused", () => expect(pollDelay(true)).toBe(1000));
  test("polls every five seconds when not focused", () => expect(pollDelay(false)).toBe(5000));
});
