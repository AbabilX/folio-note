import { describe, expect, test } from "bun:test";
import { MIN_IMAGE_WIDTH, clampWidth, draggedWidth, presetWidth } from "./image-size";

describe("clampWidth", () => {
  test("keeps a width inside the column", () => expect(clampWidth(300, 700)).toBe(300));
  test("never smaller than the minimum", () => expect(clampWidth(10, 700)).toBe(MIN_IMAGE_WIDTH));
  test("never wider than the column", () => expect(clampWidth(900, 700)).toBe(700));
  test("rounds", () => expect(clampWidth(300.6, 700)).toBe(301));
});

describe("draggedWidth", () => {
  const start = { startWidth: 300, columnWidth: 700 };
  test("right handle grows to the right", () => expect(draggedWidth({ ...start, deltaX: 50, side: "right", align: null })).toBe(350));
  test("left handle grows to the left", () => expect(draggedWidth({ ...start, deltaX: -50, side: "left", align: null })).toBe(350));
  test("centered image grows on both sides", () => expect(draggedWidth({ ...start, deltaX: 50, side: "right", align: "center" })).toBe(400));
  test("stays inside limits", () => {
    expect(draggedWidth({ ...start, deltaX: -1000, side: "right", align: null })).toBe(MIN_IMAGE_WIDTH);
    expect(draggedWidth({ ...start, deltaX: 1000, side: "right", align: null })).toBe(700);
  });
});

describe("presetWidth", () => {
  test("quarter and half of the column", () => {
    expect(presetWidth("quarter", 800)).toBe(200);
    expect(presetWidth("half", 800)).toBe(400);
  });
  test("original size has no width", () => expect(presetWidth("original", 800)).toBeNull());
  test("full width is the column", () => expect(presetWidth("full", 800)).toBe(800));
  test("a small column still respects the minimum", () => expect(presetWidth("quarter", 200)).toBe(MIN_IMAGE_WIDTH));
});
