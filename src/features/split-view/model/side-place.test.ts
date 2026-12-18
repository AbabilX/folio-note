import { describe, expect, test } from "bun:test";
import { sideOnLeftAfter } from "./side-place";

describe("sideOnLeftAfter", () => {
  test("an explicit place wins", () => {
    expect(sideOnLeftAfter("left", { sideOpen: false, sideOnLeft: false })).toBe(true);
    expect(sideOnLeftAfter("right", { sideOpen: true, sideOnLeft: true })).toBe(false);
  });

  test("keep stays where the open side pane already is", () => {
    expect(sideOnLeftAfter("keep", { sideOpen: true, sideOnLeft: true })).toBe(true);
  });

  test("a closed side pane opens on the right by default", () => {
    expect(sideOnLeftAfter("keep", { sideOpen: false, sideOnLeft: true })).toBe(false);
  });
});
