import { describe, expect, test } from "bun:test";
import { ACCENTS, accentColor, softColor } from "./accents";

describe("accents", () => {
  test("offers six to eight colors", () => {
    expect(ACCENTS.length).toBeGreaterThanOrEqual(6);
    expect(ACCENTS.length).toBeLessThanOrEqual(8);
  });

  test("finds a color by id and falls back to the first", () => {
    expect(accentColor("green")).toBe(ACCENTS.find((accent) => accent.id === "green")!.hex);
    expect(accentColor("unknown")).toBe(ACCENTS[0].hex);
  });

  test("makes a soft version of a color", () => {
    expect(softColor("#3b6ef5", 0.12)).toBe("rgba(59, 110, 245, 0.12)");
    expect(softColor("#000000", 0.5)).toBe("rgba(0, 0, 0, 0.5)");
  });
});
