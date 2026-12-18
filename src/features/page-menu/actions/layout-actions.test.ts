import { describe, expect, test } from "bun:test";
import { DEFAULT_LAYOUT } from "../model/page-layout";
import { changedLayout } from "./layout-actions";

describe("changedLayout", () => {
  test("picks a font and toggles the switches", () => {
    expect(changedLayout(DEFAULT_LAYOUT, "font-mono").font).toBe("mono");
    expect(changedLayout(DEFAULT_LAYOUT, "small-text").small).toBe(true);
    expect(changedLayout({ ...DEFAULT_LAYOUT, full: true }, "full-width").full).toBe(false);
  });
});
