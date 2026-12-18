import { describe, expect, test } from "bun:test";
import { AGENT_CARD_PADDING, KEY_STEP, LIMITS, MIN_MAIN_WIDTH, dragLimits, resolveWidths, sanitizeWidth, stepWidth } from "./panel-limits";

const BIG_WINDOW = 2400;

describe("sanitizeWidth", () => {
  test("keeps a width inside the limits", () => {
    expect(sanitizeWidth("left", 300)).toBe(300);
  });

  test("clamps to the limits", () => {
    expect(sanitizeWidth("left", 50)).toBe(LIMITS.left.min);
    expect(sanitizeWidth("left", 9000)).toBe(LIMITS.left.max);
    expect(sanitizeWidth("right", 10)).toBe(LIMITS.right.min);
    expect(sanitizeWidth("right", 9000)).toBe(LIMITS.right.max);
  });

  test("falls back to the default for anything that is not a number", () => {
    expect(sanitizeWidth("left", undefined)).toBe(LIMITS.left.initial);
    expect(sanitizeWidth("right", "wide")).toBe(LIMITS.right.initial);
    expect(sanitizeWidth("right", Number.NaN)).toBe(LIMITS.right.initial);
  });
});

describe("resolveWidths", () => {
  const base = { leftWidth: 300, rightWidth: 400, leftOpen: true, rightOpen: true, wide: false, windowWidth: BIG_WINDOW };

  test("uses the saved widths when there is room", () => {
    expect(resolveWidths(base)).toEqual({ left: 300, right: 400 });
  });

  test("wide means the right maximum", () => {
    expect(resolveWidths({ ...base, wide: true }).right).toBe(LIMITS.right.max);
  });

  test("a small window keeps the main card at its minimum", () => {
    const windowWidth = 1000;
    const { left, right } = resolveWidths({ ...base, leftWidth: 420, rightWidth: 640, windowWidth });
    const used = left + right + AGENT_CARD_PADDING;
    expect(windowWidth - used).toBeGreaterThanOrEqual(MIN_MAIN_WIDTH);
    expect(left).toBeGreaterThanOrEqual(LIMITS.left.min);
    expect(right).toBeGreaterThanOrEqual(LIMITS.right.min);
  });

  test("a closed side does not take room from the other", () => {
    expect(resolveWidths({ ...base, leftOpen: false, rightWidth: 640, windowWidth: 1100 }).right).toBe(640);
  });
});

describe("dragLimits", () => {
  const state = { left: 300, right: 400, leftOpen: true, rightOpen: true, windowWidth: BIG_WINDOW };

  test("is the plain limits in a big window", () => {
    expect(dragLimits("left", state)).toEqual({ min: LIMITS.left.min, max: LIMITS.left.max });
    expect(dragLimits("right", state)).toEqual({ min: LIMITS.right.min, max: LIMITS.right.max });
  });

  test("shrinks the dragged side maximum so the main card keeps its minimum", () => {
    const windowWidth = 1100;
    const limits = dragLimits("left", { ...state, windowWidth });
    expect(limits.max).toBe(windowWidth - MIN_MAIN_WIDTH - 16 - (400 + AGENT_CARD_PADDING));
  });

  test("the maximum never drops below the minimum", () => {
    expect(dragLimits("left", { ...state, windowWidth: 600 }).max).toBe(LIMITS.left.min);
  });
});

describe("stepWidth", () => {
  test("moves by the key step and stays inside the limits", () => {
    const limits = { min: 200, max: 420 };
    expect(stepWidth(264, 1, limits)).toBe(264 + KEY_STEP);
    expect(stepWidth(264, -1, limits)).toBe(264 - KEY_STEP);
    expect(stepWidth(410, 1, limits)).toBe(420);
    expect(stepWidth(205, -1, limits)).toBe(200);
  });
});
