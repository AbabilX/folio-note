import { describe, expect, test } from "bun:test";
import { GRADIENT_NAMES, parseCover } from "./cover";

const ID = "a".repeat(64);

describe("page cover", () => {
  test("has at least ten differently named gradients", () => {
    expect(GRADIENT_NAMES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(GRADIENT_NAMES).size).toBe(GRADIENT_NAMES.length);
  });

  test("reads a gradient and a picture", () => {
    expect(parseCover({ kind: "gradient", name: "dawn" })).toEqual({ kind: "gradient", name: "dawn" });
    expect(parseCover({ kind: "image", id: ID, y: 30 })).toEqual({ kind: "image", id: ID, y: 30 });
  });

  test("keeps the position between 0 and 100 and defaults to the middle", () => {
    expect(parseCover({ kind: "image", id: ID, y: 400 })).toEqual({ kind: "image", id: ID, y: 100 });
    expect(parseCover({ kind: "image", id: ID, y: -3 })).toEqual({ kind: "image", id: ID, y: 0 });
    expect(parseCover({ kind: "image", id: ID, y: "top" })).toEqual({ kind: "image", id: ID, y: 50 });
  });

  test("ignores unknown or damaged values", () => {
    const bad = [null, 4, "dawn", [], {}, { kind: "video" }, { kind: "gradient", name: "neon" }, { kind: "image" }, { kind: "image", id: "../x y" }, { kind: "image", id: "a".repeat(101) }];
    for (const value of bad) expect(parseCover(value)).toBeUndefined();
  });
});
