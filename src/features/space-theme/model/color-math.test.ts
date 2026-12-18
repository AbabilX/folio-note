import { describe, expect, test } from "bun:test";
import { hexToRgb, hslToHex, luminance, mixHex, rgbToHex } from "./color-math";

describe("color math", () => {
  test("hex and rgb round trip", () => {
    expect(hexToRgb("#3366ff")).toEqual({ red: 51, green: 102, blue: 255 });
    expect(rgbToHex({ red: 51, green: 102, blue: 255 })).toBe("#3366ff");
  });

  test("hsl to hex", () => {
    expect(hslToHex(0, 1, 0.5)).toBe("#ff0000");
    expect(hslToHex(120, 1, 0.25)).toBe("#008000");
    expect(hslToHex(0, 0, 1)).toBe("#ffffff");
  });

  test("mixes two colors", () => {
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixHex("#123456", "#ffffff", 0)).toBe("#123456");
  });

  test("relative luminance", () => {
    expect(luminance("#ffffff")).toBeCloseTo(1, 5);
    expect(luminance("#000000")).toBeCloseTo(0, 5);
    expect(luminance("#808080")).toBeCloseTo(0.2159, 3);
  });
});
