import { describe, expect, test } from "bun:test";
import { MIN_PAGE_MARGIN_PX, marginOrMinimum } from "./page-margin";

describe("marginOrMinimum", () => {
  test("lifts a missing or tiny margin to the minimum", () => {
    expect(marginOrMinimum("0px")).toBe(MIN_PAGE_MARGIN_PX);
    expect(marginOrMinimum("")).toBe(MIN_PAGE_MARGIN_PX);
    expect(marginOrMinimum("4.5px")).toBe(MIN_PAGE_MARGIN_PX);
  });

  test("keeps a real Word margin", () => {
    expect(marginOrMinimum("96px")).toBe(96);
  });
});
