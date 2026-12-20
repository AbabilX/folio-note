import { describe, expect, test } from "bun:test";
import { fitWidthScale, zoomIn, zoomOut } from "./zoom";

describe("zoom", () => {
  test("steps up and down through fixed levels", () => {
    expect(zoomIn(1)).toBe(1.25);
    expect(zoomOut(1)).toBe(0.75);
    expect(zoomIn(1.1)).toBe(1.25);
    expect(zoomOut(1.1)).toBe(1);
  });

  test("stops at the ends", () => {
    expect(zoomIn(4)).toBe(4);
    expect(zoomOut(0.25)).toBe(0.25);
  });

  test("fit width uses the space minus padding", () => {
    expect(fitWidthScale(612, 660)).toBe(1);
    expect(fitWidthScale(0, 660)).toBe(1);
  });

  test("fit width never blows a small page up past 125%", () => {
    expect(fitWidthScale(595, 1200)).toBe(1.25);
    expect(fitWidthScale(300, 5000)).toBe(1.25);
  });
});
