import { describe, expect, test } from "bun:test";
import {
  canSwipeSpaces,
  createSwipeState,
  endSwipeGesture,
  followFinger,
  pickAxis,
  releaseStep,
  stepSwipeWheel,
} from "./swipe-gesture";

const width = 240;
const baseInput = { width, canGoBack: true, canGoNext: true };

describe("pickAxis", () => {
  test("first clear movement decides the axis", () => {
    expect(pickAxis("none", 12, 2)).toBe("x");
    expect(pickAxis("none", 2, 12)).toBe("y");
  });

  test("tiny movement decides nothing yet", () => {
    expect(pickAxis("none", 1, 1)).toBe("none");
  });

  test("a decided axis stays for the whole gesture", () => {
    expect(pickAxis("x", 0, 50)).toBe("x");
    expect(pickAxis("y", 50, 0)).toBe("y");
  });
});

describe("followFinger", () => {
  test("content moves opposite to scroll delta", () => {
    expect(followFinger(0, 30, true, true, width)).toBe(-30);
    expect(followFinger(0, -30, true, true, width)).toBe(30);
  });

  test("pulls with resistance where no space waits", () => {
    expect(followFinger(0, 30, true, false, width)).toBe(-9);
    expect(followFinger(0, -30, false, true, width)).toBe(9);
  });

  test("never moves more than one full width", () => {
    expect(followFinger(-230, 50, true, true, width)).toBe(-width);
  });
});

describe("releaseStep", () => {
  test("goes to next space past a quarter of the width", () => {
    expect(releaseStep(-70, width, true, true)).toBe(1);
  });

  test("goes back to previous space", () => {
    expect(releaseStep(70, width, true, true)).toBe(-1);
  });

  test("snaps back on a short pull", () => {
    expect(releaseStep(-30, width, true, true)).toBe(0);
  });

  test("never steps where no space exists", () => {
    expect(releaseStep(-200, width, true, false)).toBe(0);
    expect(releaseStep(200, width, false, true)).toBe(0);
  });

  test("a smaller threshold scale needs a shorter pull", () => {
    expect(releaseStep(-50, width, true, true, 1)).toBe(0);
    expect(releaseStep(-50, width, true, true, 0.6)).toBe(1);
    expect(releaseStep(-70, width, true, true, 1.6)).toBe(0);
  });
});

describe("canSwipeSpaces", () => {
  test("a single space has nowhere to swipe to", () => {
    expect(canSwipeSpaces(0)).toBe(false);
    expect(canSwipeSpaces(1)).toBe(false);
  });

  test("two or more spaces can be swiped", () => {
    expect(canSwipeSpaces(2)).toBe(true);
    expect(canSwipeSpaces(5)).toBe(true);
  });
});

describe("stepSwipeWheel", () => {
  test("commits immediately once drag crosses threshold", () => {
    let state = createSwipeState();
    let step = stepSwipeWheel(state, { ...baseInput, deltaX: 25, deltaY: 0, now: 10 });
    expect(step.action).toBe("drag");
    expect(step.state.offset).toBe(-25);
    expect(step.preventDefault).toBe(true);

    state = step.state;
    step = stepSwipeWheel(state, { ...baseInput, deltaX: 40, deltaY: 0, now: 20 });
    expect(step.action).toBe("commit");
    expect(step.direction).toBe(1);
    expect(step.preventDefault).toBe(true);
  });

  test("absorbs single flick ramp-up, decaying momentum tail, and subpixel jitter", () => {
    let state = createSwipeState();
    const deltas = [25, 45, 70, 85, 65, 48, 34, 22, 14, 9, 5, 6, 4, 5, 2, 1];
    let commits = 0;
    let now = 0;
    for (const deltaX of deltas) {
      now += 16;
      const res = stepSwipeWheel(state, { ...baseInput, deltaX, deltaY: 0, now });
      if (res.action === "commit") commits += 1;
      state = res.state;
    }
    expect(commits).toBe(1);
  });

  test("allows an intentional second flick after cooldown and decay", () => {
    let state = createSwipeState();
    let res = stepSwipeWheel(state, { ...baseInput, deltaX: 70, deltaY: 0, now: 0 });
    expect(res.action).toBe("commit");
    state = res.state;

    res = stepSwipeWheel(state, { ...baseInput, deltaX: 20, deltaY: 0, now: 60 });
    state = res.state;
    res = stepSwipeWheel(state, { ...baseInput, deltaX: 6, deltaY: 0, now: 160 });
    state = res.state;

    res = stepSwipeWheel(state, { ...baseInput, deltaX: 30, deltaY: 0, now: 300 });
    expect(res.action).toBe("drag");
    state = res.state;

    res = stepSwipeWheel(state, { ...baseInput, deltaX: 40, deltaY: 0, now: 316 });
    expect(res.action).toBe("commit");
    expect(res.direction).toBe(1);
  });

  test("allows reversing direction after short cooldown", () => {
    let state = createSwipeState();
    let res = stepSwipeWheel(state, { ...baseInput, deltaX: 70, deltaY: 0, now: 0 });
    expect(res.action).toBe("commit");
    state = res.state;

    res = stepSwipeWheel(state, { ...baseInput, deltaX: -35, deltaY: 0, now: 180 });
    expect(res.action).toBe("drag");
    expect(res.state.offset).toBe(35);
    state = res.state;

    res = stepSwipeWheel(state, { ...baseInput, deltaX: -35, deltaY: 0, now: 196 });
    expect(res.action).toBe("commit");
    expect(res.direction).toBe(-1);
  });

  test("does not intercept vertical scrolling", () => {
    const res = stepSwipeWheel(createSwipeState(), { ...baseInput, deltaX: 1, deltaY: 20, now: 10 });
    expect(res.action).toBe("ignore");
    expect(res.preventDefault).toBe(false);
    expect(res.state.axis).toBe("y");
  });

  test("short pull settles back when gesture ends, locked gesture only resets", () => {
    const dragged = stepSwipeWheel(createSwipeState(), { ...baseInput, deltaX: 25, deltaY: 0, now: 10 });
    const endedDrag = endSwipeGesture(dragged.state);
    expect(endedDrag.action).toBe("settle");
    expect(endedDrag.state.offset).toBe(0);

    const committed = stepSwipeWheel(createSwipeState(), { ...baseInput, deltaX: 70, deltaY: 0, now: 10 });
    const endedLocked = endSwipeGesture(committed.state);
    expect(endedLocked.action).toBe("reset");
    expect(endedLocked.state.lockedDirection).toBe(0);
  });

  test("never commits past boundary spaces", () => {
    let state = createSwipeState();
    const res = stepSwipeWheel(state, { width, canGoBack: true, canGoNext: false, deltaX: 120, deltaY: 0, now: 10 });
    expect(res.action).toBe("drag");
    expect(res.direction).toBe(0);
    expect(endSwipeGesture(res.state).action).toBe("settle");
  });
});
