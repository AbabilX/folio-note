import { expect, test } from "bun:test";
import { scrollTopFor } from "./reveal";

const view = { rowHeight: 36, viewportHeight: 400, covered: 72 };

test("a row in view does not scroll", () => {
  expect(scrollTopFor({ ...view, row: 3, scrollTop: 36 })).toBe(36);
});

test("a row above goes to the top, a row below to the bottom", () => {
  expect(scrollTopFor({ ...view, row: 1, scrollTop: 400 })).toBe(36);
  expect(scrollTopFor({ ...view, row: 100, scrollTop: 0 })).toBe(101 * 36 - 328);
});
