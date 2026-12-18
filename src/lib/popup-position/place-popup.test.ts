import { describe, expect, test } from "bun:test";
import { placePopup } from "./place-popup";

const viewport = { width: 1000, height: 800 };
const popup = { width: 260, height: 300 };

describe("placePopup", () => {
  test("opens below the anchor when there is room", () => {
    const placement = placePopup({ anchor: { x: 100, y: 100, height: 20 }, popup, viewport });
    expect(placement.side).toBe("below");
    expect(placement.top).toBe(120);
    expect(placement.left).toBe(100);
    expect(placement.maxHeight).toBe(672);
  });

  test("flips above when near the bottom and there is more room above", () => {
    const placement = placePopup({ anchor: { x: 100, y: 700, height: 20 }, popup, viewport });
    expect(placement.side).toBe("above");
    expect(placement.top).toBe(400);
    expect(placement.maxHeight).toBe(692);
  });

  test("stays below when the space above is smaller", () => {
    const placement = placePopup({ anchor: { x: 100, y: 120 }, popup: { width: 260, height: 700 }, viewport });
    expect(placement.side).toBe("below");
    expect(placement.maxHeight).toBe(672);
  });

  test("shifts left when near the right edge", () => {
    const placement = placePopup({ anchor: { x: 950, y: 100 }, popup, viewport });
    expect(placement.left).toBe(1000 - 260 - 8);
  });

  test("never goes past the left edge", () => {
    const placement = placePopup({ anchor: { x: -40, y: 100 }, popup, viewport });
    expect(placement.left).toBe(8);
  });

  test("caps the height in a tiny window", () => {
    const placement = placePopup({
      anchor: { x: 10, y: 50 },
      popup: { width: 260, height: 500 },
      viewport: { width: 400, height: 200 },
    });
    expect(placement.maxHeight).toBe(142);
    expect(placement.top + placement.maxHeight).toBeLessThanOrEqual(200 - 8);
  });

  test("a point anchor from a right click flips above near the bottom", () => {
    const placement = placePopup({ anchor: { x: 500, y: 790 }, popup, viewport });
    expect(placement.side).toBe("above");
    expect(placement.top).toBe(490);
  });

  test("respects a height limit", () => {
    const placement = placePopup({ anchor: { x: 0, y: 0 }, popup, viewport, maxHeightLimit: 320 });
    expect(placement.maxHeight).toBe(320);
  });

  test("a submenu opens to the right of its anchor", () => {
    const placement = placePopup({
      anchor: { x: 100, y: 200, width: 260, height: 32 },
      popup,
      viewport,
      preferred: "right",
    });
    expect(placement.side).toBe("right");
    expect(placement.left).toBe(360);
    expect(placement.top).toBe(200);
  });

  test("a submenu flips left when there is no room on the right", () => {
    const placement = placePopup({
      anchor: { x: 700, y: 200, width: 260, height: 32 },
      popup,
      viewport,
      preferred: "right",
    });
    expect(placement.side).toBe("left");
    expect(placement.left).toBe(440);
  });

  test("a submenu shifts up to fit near the bottom", () => {
    const placement = placePopup({
      anchor: { x: 100, y: 700, width: 260, height: 32 },
      popup,
      viewport,
      preferred: "right",
    });
    expect(placement.top).toBe(800 - 8 - 300);
  });
});
