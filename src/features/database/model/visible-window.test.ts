import { describe, expect, test } from "bun:test";
import { visibleWindow } from "./visible-window";

const at = (scrollTop: number, rowCount = 1000, rowHeight = 20) => visibleWindow({ scrollTop, viewportHeight: 100, rowHeight, rowCount, overscan: 2 });

describe("visibleWindow", () => {
  test("rows in view plus overscan", () => {
    expect(at(0)).toEqual({ first: 0, last: 6 });
    expect(at(210)).toEqual({ first: 8, last: 17 });
  });

  test("odd input", () => {
    expect(at(-50)).toEqual({ first: 0, last: 6 });
    expect(at(1e9)).toEqual({ first: 993, last: 999 });
    expect(at(0, 0)).toEqual({ first: 0, last: -1 });
    expect(at(0, 3)).toEqual({ first: 0, last: 2 });
    expect(at(0, 10, 0)).toEqual({ first: 0, last: 9 });
  });
});
