import { describe, expect, test } from "bun:test";
import { contrastRatio, hexToHsl, hexToRgb, hslToHex, luminance, mixHex, rgbToHex } from "./color-math";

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

  test("hex to hsl", () => {
    expect(hexToHsl("#ff0000")).toEqual({ hue: 0, saturation: 1, lightness: 0.5 });
    expect(hexToHsl("#ffffff")).toEqual({ hue: 0, saturation: 0, lightness: 1 });
    const { hue, saturation, lightness } = hexToHsl("#008000");
    expect(hue).toBeCloseTo(120, 3);
    expect(saturation).toBeCloseTo(1, 3);
    expect(lightness).toBeCloseTo(0.251, 2);
  });

  test("hsl survives a round trip", () => {
    for (const hex of ["#3366ff", "#cfc6f2", "#7b2f5c", "#f4e58f"]) {
      const { hue, saturation, lightness } = hexToHsl(hex);
      expect(hslToHex(hue, saturation, lightness)).toBe(hex);
    }
  });

  test("contrast ratio", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 3);
    expect(contrastRatio("#ffffff", "#000000")).toBeCloseTo(21, 3);
    expect(contrastRatio("#777777", "#777777")).toBeCloseTo(1, 5);
  });
});
