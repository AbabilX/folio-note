import { describe, expect, test } from "bun:test";
import { MOTION_MS, motionTime } from "./motion";

describe("motionTime", () => {
  test("keeps the full time when motion is allowed", () => {
    expect(motionTime(false)).toBe(MOTION_MS);
  });

  test("drops to zero when the user wants less motion", () => {
    expect(motionTime(true)).toBe(0);
  });
});
