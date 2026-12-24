import { expect, test } from "bun:test";
import { scrollLeftToShow } from "./tab-scroll";

test("a tab that is in view keeps the strip where it is", () => {
  expect(scrollLeftToShow({ left: 40, width: 80 }, { scrollLeft: 0, width: 300 })).toBe(0);
});

test("a tab past the right edge moves the strip just enough", () => {
  expect(scrollLeftToShow({ left: 280, width: 80 }, { scrollLeft: 0, width: 300 })).toBe(60);
});

test("a tab before the left edge moves the strip back to it", () => {
  expect(scrollLeftToShow({ left: 40, width: 80 }, { scrollLeft: 100, width: 300 })).toBe(40);
});
