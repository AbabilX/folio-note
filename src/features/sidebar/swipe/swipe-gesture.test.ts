import { describe, expect, test } from "bun:test";
import { emptySwipe, readSwipe } from "./swipe-gesture";

describe("readSwipe", () => {
  test("switches forward after enough rightward travel", () => {
    let state = emptySwipe();
    let step = 0;
    for (let time = 0; time < 100; time += 10) {
      const result = readSwipe(state, { deltaX: 20, deltaY: 0, time });
      state = result.state;
      if (result.step !== 0) step = result.step;
    }
    expect(step).toBe(1);
  });

  test("switches backward on leftward travel", () => {
    let state = emptySwipe();
    const steps: number[] = [];
    for (let time = 0; time < 60; time += 10) {
      const result = readSwipe(state, { deltaX: -30, deltaY: 2, time });
      state = result.state;
      steps.push(result.step);
    }
    expect(steps.filter((step) => step !== 0)).toEqual([-1]);
  });

  test("switches only once per gesture", () => {
    let state = emptySwipe();
    const steps: number[] = [];
    for (let time = 0; time < 300; time += 10) {
      const result = readSwipe(state, { deltaX: 40, deltaY: 0, time });
      state = result.state;
      steps.push(result.step);
    }
    expect(steps.filter((step) => step !== 0).length).toBe(1);
  });

  test("a pause ends the gesture so the next swipe counts", () => {
    let state = emptySwipe();
    state = readSwipe(state, { deltaX: 100, deltaY: 0, time: 0 }).state;
    const next = readSwipe(state, { deltaX: 100, deltaY: 0, time: 1000 });
    expect(next.step).toBe(1);
  });

  test("ignores mostly vertical scrolling", () => {
    let state = emptySwipe();
    let step = 0;
    for (let time = 0; time < 100; time += 10) {
      const result = readSwipe(state, { deltaX: 30, deltaY: 60, time });
      state = result.state;
      if (result.step !== 0) step = result.step;
    }
    expect(step).toBe(0);
  });

  test("small wiggles do not switch", () => {
    const result = readSwipe(emptySwipe(), { deltaX: 50, deltaY: 0, time: 0 });
    expect(result.step).toBe(0);
  });
});
