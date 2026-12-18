import { describe, expect, test } from "bun:test";
import { DEFAULT_RATIO, MIN_PANE_WIDTH, clampRatio, ratioAt } from "./ratio";

describe("clampRatio", () => {
  test("keeps a ratio that leaves both panes wide enough", () => {
    expect(clampRatio(0.6, 1000)).toBe(0.6);
  });

  test("keeps the main pane at least the minimum width", () => {
    expect(clampRatio(0.1, 1000)).toBe(MIN_PANE_WIDTH / 1000);
  });

  test("keeps the side pane at least the minimum width", () => {
    expect(clampRatio(0.95, 1000)).toBe(1 - MIN_PANE_WIDTH / 1000);
  });

  test("splits in half when there is no room for both minimums", () => {
    expect(clampRatio(0.8, 500)).toBe(DEFAULT_RATIO);
  });

  test("bad values fall back to half", () => {
    expect(clampRatio(Number.NaN, 1000)).toBe(DEFAULT_RATIO);
  });
});

describe("ratioAt", () => {
  test("turns a pointer offset into a clamped ratio", () => {
    expect(ratioAt(400, 1000)).toBe(0.4);
    expect(ratioAt(-50, 1000)).toBe(0.28);
    expect(ratioAt(0, 0)).toBe(DEFAULT_RATIO);
  });
});
