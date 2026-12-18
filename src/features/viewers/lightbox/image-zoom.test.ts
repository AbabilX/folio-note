import { describe, expect, test } from "bun:test";
import { FIT_VIEW, clampPan, fitScale, toggleFitOrActual, zoomAround, zoomPercent } from "./image-zoom";

describe("fitScale", () => {
  test("shrinks a big image to fit", () => expect(fitScale({ width: 2000, height: 1000 }, { width: 1000, height: 1000 })).toBe(0.5));
  test("never grows a small image", () => expect(fitScale({ width: 100, height: 100 }, { width: 1000, height: 1000 })).toBe(1));
  test("no size yet", () => expect(fitScale({ width: 0, height: 0 }, { width: 1000, height: 1000 })).toBe(1));
});

describe("zoomAround", () => {
  test("zooming at the center keeps the image centered", () => {
    expect(zoomAround(FIT_VIEW, 2, { x: 0, y: 0 }, 1)).toEqual({ scale: 2, x: 0, y: 0 });
  });
  test("zooming at a point keeps that point still", () => {
    expect(zoomAround(FIT_VIEW, 2, { x: 100, y: 50 }, 1)).toEqual({ scale: 2, x: -100, y: -50 });
  });
  test("cannot zoom below fit", () => expect(zoomAround(FIT_VIEW, 0.5, { x: 0, y: 0 }, 1)).toEqual(FIT_VIEW));
  test("cannot zoom past the maximum", () => expect(zoomAround(FIT_VIEW, 100, { x: 0, y: 0 }, 1).scale).toBe(8));
});

describe("clampPan", () => {
  test("no pan at fit", () => expect(clampPan({ scale: 1, x: 40, y: 40 }, { width: 500, height: 500 }, { width: 800, height: 800 })).toEqual(FIT_VIEW));
  test("pan stops at the image edge", () => {
    expect(clampPan({ scale: 2, x: 999, y: -999 }, { width: 500, height: 500 }, { width: 800, height: 800 })).toEqual({ scale: 2, x: 100, y: -100 });
  });
});

describe("percent and toggle", () => {
  test("percent is of the real pixels", () => expect(zoomPercent({ scale: 2, x: 0, y: 0 }, 0.5)).toBe(100));
  test("toggle goes to real size, then back to fit", () => {
    expect(toggleFitOrActual(FIT_VIEW, 0.25)).toEqual({ scale: 4, x: 0, y: 0 });
    expect(toggleFitOrActual({ scale: 4, x: 10, y: 0 }, 0.25)).toEqual(FIT_VIEW);
  });
  test("toggle on an image already at real size zooms in", () => {
    expect(toggleFitOrActual(FIT_VIEW, 1)).toEqual({ scale: 2, x: 0, y: 0 });
  });
});
