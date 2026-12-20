import { describe, expect, test } from "bun:test";
import { currentPage } from "./current-page";

const pages = [
  { number: 1, bottom: 300 },
  { number: 2, bottom: 620 },
  { number: 3, bottom: 940 },
];

describe("currentPage", () => {
  test("is the first page that still reaches the reading line", () => {
    expect(currentPage(pages, 100)).toBe(1);
    expect(currentPage(pages, 400)).toBe(2);
    expect(currentPage(pages, 700)).toBe(3);
  });

  test("stays on the last page past the end", () => {
    expect(currentPage(pages, 5000)).toBe(3);
  });

  test("is page 1 when there are no pages yet", () => {
    expect(currentPage([], 100)).toBe(1);
  });
});
