import { describe, expect, test } from "bun:test";
import { HALF_LEVEL, clampLevel, fractionOf, isKnownProgress, liquidAria, restingLevel } from "./liquid-level";

describe("clampLevel", () => {
  test("keeps values between 0 and 1", () => {
    expect(clampLevel(0.4)).toBe(0.4);
    expect(clampLevel(-3)).toBe(0);
    expect(clampLevel(7)).toBe(1);
  });

  test("treats numbers that are not real as empty", () => {
    expect(clampLevel(Number.NaN)).toBe(0);
    expect(clampLevel(Number.POSITIVE_INFINITY)).toBe(0);
  });
});

describe("isKnownProgress", () => {
  test("is true only for real numbers", () => {
    expect(isKnownProgress(0)).toBe(true);
    expect(isKnownProgress(0.5)).toBe(true);
    expect(isKnownProgress(undefined)).toBe(false);
    expect(isKnownProgress(Number.NaN)).toBe(false);
  });
});

describe("fractionOf", () => {
  test("divides done by total", () => {
    expect(fractionOf(1, 4)).toBe(0.25);
  });

  test("never goes past full", () => {
    expect(fractionOf(9, 4)).toBe(1);
  });

  test("is unknown when the total is not known", () => {
    expect(fractionOf(5, 0)).toBeUndefined();
    expect(fractionOf(5, -1)).toBeUndefined();
  });
});

describe("restingLevel", () => {
  test("is the value when progress is known", () => {
    expect(restingLevel(0.3)).toBe(0.3);
    expect(restingLevel(2)).toBe(1);
  });

  test("is half when progress is unknown", () => {
    expect(restingLevel(undefined)).toBe(HALF_LEVEL);
  });
});

describe("liquidAria", () => {
  test("reports the percent when progress is known", () => {
    expect(liquidAria(0.426, "Importing")).toEqual({
      role: "progressbar",
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": 43,
      "aria-label": "Importing",
    });
  });

  test("clamps the percent", () => {
    expect(liquidAria(4, "x")["aria-valuenow"]).toBe(100);
  });

  test("marks the bar busy and gives no percent when progress is unknown", () => {
    const aria = liquidAria(undefined, "Saving");
    expect(aria).toEqual({ role: "progressbar", "aria-busy": true, "aria-label": "Saving" });
    expect("aria-valuenow" in aria).toBe(false);
  });

  test("falls back to a plain label", () => {
    expect(liquidAria(undefined, undefined)["aria-label"]).toBe("Working");
    expect(liquidAria(0.5, undefined)["aria-label"]).toBe("Working");
  });
});
