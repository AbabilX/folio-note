import { describe, expect, test } from "bun:test";
import { handleLayout, roomBeside } from "./handle-room";

describe("the buttons beside a block", () => {
  test("a normal page has room for the plus and the handle", () => {
    expect(handleLayout(56)).toEqual({ showPlus: true, compact: false, width: 52 });
  });

  test("between two columns only the handle fits", () => {
    expect(handleLayout(30)).toEqual({ showPlus: false, compact: false, width: 28 });
  });

  test("a narrow pane gets a smaller handle that stays inside the page", () => {
    expect(handleLayout(24)).toEqual({ showPlus: false, compact: true, width: 22 });
    expect(handleLayout(24).width).toBeLessThanOrEqual(24);
  });
});

describe("the free room left of a block", () => {
  const box = (left: number, right: number) => ({ left, right });

  test("ends at the edge of the page", () => {
    expect(roomBeside({ blockLeft: 156, page: box(100, 900), columnBefore: null, marker: 0 })).toBe(56);
  });

  test("leaves the list marker free", () => {
    expect(roomBeside({ blockLeft: 182, page: box(100, 900), columnBefore: null, marker: 26 })).toBe(56);
  });

  test("ends at the column before it", () => {
    expect(roomBeside({ blockLeft: 530, page: box(100, 900), columnBefore: box(156, 500), marker: 0 })).toBe(30);
  });

  test("columns under each other do not get in the way", () => {
    expect(roomBeside({ blockLeft: 124, page: box(100, 500), columnBefore: box(124, 476), marker: 0 })).toBe(24);
  });
});
