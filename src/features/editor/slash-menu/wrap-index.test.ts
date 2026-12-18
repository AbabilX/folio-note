import { describe, expect, test } from "bun:test";
import { wrapIndex } from "./wrap-index";

describe("wrapIndex", () => {
  test("moves down", () => expect(wrapIndex(0, 1, 5)).toBe(1));
  test("wraps past the end", () => expect(wrapIndex(4, 1, 5)).toBe(0));
  test("wraps before the start", () => expect(wrapIndex(0, -1, 5)).toBe(4));
  test("empty list stays at zero", () => expect(wrapIndex(0, 1, 0)).toBe(0));
});
