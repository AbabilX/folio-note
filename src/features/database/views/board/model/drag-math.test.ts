import { describe, expect, test } from "bun:test";
import { edgeStep, slotFromMiddles } from "./drag-math";

describe("drag math", () => {
  test("the slot is before the first card whose middle is below the pointer", () => {
    expect(slotFromMiddles([10, 30, 50], 5)).toBe(0);
    expect(slotFromMiddles([10, 30, 50], 31)).toBe(2);
    expect(slotFromMiddles([10, 30, 50], 90)).toBe(3);
  });

  test("scrolls only near the edges, faster when closer", () => {
    expect(edgeStep(200, 0, 400)).toBe(0);
    expect(edgeStep(0, 0, 400)).toBeLessThan(edgeStep(30, 0, 400));
    expect(edgeStep(0, 0, 400)).toBeLessThan(0);
    expect(edgeStep(399, 0, 400)).toBeGreaterThan(0);
  });
});
