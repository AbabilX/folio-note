import { describe, expect, test } from "bun:test";
import { moreMenuItems, stepIndex } from "./more-menu-items";

describe("moreMenuItems", () => {
  test("lists history, setup, width toggle and close in order", () => {
    expect(moreMenuItems(false).map((item) => item.id)).toEqual(["history", "setup", "wide", "close"]);
  });

  test("width label offers wide while narrow", () => {
    const item = moreMenuItems(false).find((entry) => entry.id === "wide");
    expect(item?.label).toBe("Make wide");
  });

  test("width label offers narrow while wide", () => {
    const item = moreMenuItems(true).find((entry) => entry.id === "wide");
    expect(item?.label).toBe("Make narrow");
  });

  test("close carries the panel shortcut", () => {
    const item = moreMenuItems(false).find((entry) => entry.id === "close");
    expect(item?.shortcutId).toBe("toggle-agent-panel");
  });
});

describe("stepIndex", () => {
  test("moves down and wraps to the top", () => {
    expect(stepIndex(0, 4, 1)).toBe(1);
    expect(stepIndex(3, 4, 1)).toBe(0);
  });

  test("moves up and wraps to the bottom", () => {
    expect(stepIndex(2, 4, -1)).toBe(1);
    expect(stepIndex(0, 4, -1)).toBe(3);
  });
});
