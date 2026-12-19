import { describe, expect, test } from "bun:test";
import { cameraForNode, stepCamera } from "./camera-motion";
import { MAX_SCALE, type Camera } from "./viewport";

describe("camera-motion", () => {
  test("glides smoothly toward target and snaps cleanly when close", () => {
    let current: Camera = { x: 0, y: 0, scale: 1 };
    const target: Camera = { x: 200, y: -100, scale: 1.5 };
    const first = stepCamera(current, target, false);
    expect(first.done).toBe(false);
    expect(first.camera.x).toBeGreaterThan(0);
    expect(first.camera.x).toBeLessThan(200);

    let done = false;
    current = first.camera;
    for (let i = 0; i < 60 && !done; i++) {
      const next = stepCamera(current, target, false);
      current = next.camera;
      done = next.done;
    }
    expect(done).toBe(true);
    expect(current).toEqual(target);
  });

  test("snaps in one step when instant mode is enabled", () => {
    const target: Camera = { x: -80, y: 120, scale: 1.8 };
    const res = stepCamera({ x: 0, y: 0, scale: 1 }, target, true);
    expect(res.done).toBe(true);
    expect(res.camera).toEqual(target);
  });

  test("cameraForNode centers coordinates and ensures comfortable zoom", () => {
    const lifted = cameraForNode(50, -30, 0.6);
    expect(lifted.x).toBe(50);
    expect(lifted.y).toBe(-30);
    expect(lifted.scale).toBeCloseTo(1.15, 5);

    const preserved = cameraForNode(10, 20, 2.2);
    expect(preserved.scale).toBeCloseTo(2.2, 5);

    const clamped = cameraForNode(10, 20, 10);
    expect(clamped.scale).toBe(MAX_SCALE);
  });
});
