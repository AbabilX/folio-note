import { describe, expect, test } from "bun:test";
import { canSwipeSpaces, followFinger, pickAxis, releaseStep } from "./swipe-gesture";

const width = 240;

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
