import { describe, expect, test } from "bun:test";
import { MAX_SCALE, MIN_SCALE, fitBounds, hitTestNode, screenToWorld, worldToScreen, zoomAtPoint, type Camera } from "./viewport";

describe("viewport", () => {
  test("converts between world and screen coordinates symmetrically", () => {
    const camera: Camera = { x: 40, y: -20, scale: 1.5 };
    const screen = worldToScreen(10, 30, camera, 800, 600);
    const world = screenToWorld(screen.x, screen.y, camera, 800, 600);
    expect(world.x).toBeCloseTo(10, 6);
    expect(world.y).toBeCloseTo(30, 6);
  });

  test("zoomAtPoint keeps cursor anchor stable and clamps scale", () => {
    const start: Camera = { x: 0, y: 0, scale: 1 };
    const anchorScreen = { x: 600, y: 200 };
    const before = screenToWorld(anchorScreen.x, anchorScreen.y, start, 800, 600);
    const zoomed = zoomAtPoint(start, 2, anchorScreen.x, anchorScreen.y, 800, 600);
    const after = screenToWorld(anchorScreen.x, anchorScreen.y, zoomed, 800, 600);
    expect(zoomed.scale).toBeCloseTo(2, 6);
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);

    expect(zoomAtPoint(start, 100, 400, 300, 800, 600).scale).toBe(MAX_SCALE);
    expect(zoomAtPoint(start, 0.01, 400, 300, 800, 600).scale).toBe(MIN_SCALE);
  });

  test("fitBounds handles empty, single, and spread node layouts", () => {
    expect(fitBounds([], 800, 600)).toEqual({ x: 0, y: 0, scale: 1 });
    const single = fitBounds([{ x: 50, y: -30 }], 800, 600);
    expect(single.x).toBe(50);
    expect(single.y).toBe(-30);
    expect(single.scale).toBe(1);

    const spread = fitBounds([{ x: -500, y: -400 }, { x: 500, y: 400 }], 800, 600);
    expect(spread.x).toBeCloseTo(0, 6);
    expect(spread.y).toBeCloseTo(0, 6);
    expect(spread.scale).toBeLessThan(1);
    expect(spread.scale).toBeGreaterThanOrEqual(MIN_SCALE);
  });

  test("hitTestNode finds closest dot within hit padding", () => {
    const nodes = [
      { id: 1, x: 0, y: 0, radius: 5 },
      { id: 2, x: 40, y: 0, radius: 5 },
    ];
    expect(hitTestNode(nodes, 3, 2, 1)).toBe(1);
    expect(hitTestNode(nodes, 38, -2, 1)).toBe(2);
    expect(hitTestNode(nodes, 20, 25, 1)).toBeNull();
  });
});
