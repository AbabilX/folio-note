import { describe, expect, test } from "bun:test";
import { hexToHsl, hslToHex } from "./color-math";
import { adaptChromeColors, appThemeKind, LIGHTNESS_RANGES, type ThemeKind } from "./adapt-colors";

const KINDS: ThemeKind[] = ["light", "dark", "black"];

function sampleColors() {
  const colors: string[] = [];
  for (let hue = 0; hue < 360; hue += 30) {
    for (const saturation of [0.1, 0.5, 1]) {
      for (const lightness of [0.1, 0.5, 0.9]) colors.push(hslToHex(hue, saturation, lightness));
    }
  }
  return colors;
}

describe("adaptChromeColors", () => {
  test("lightness lands inside the range of each theme kind", () => {
    for (const kind of KINDS) {
      const { min, max } = LIGHTNESS_RANGES[kind];
      for (const color of adaptChromeColors(sampleColors(), kind)) {
        const { lightness } = hexToHsl(color);
        expect(lightness).toBeGreaterThanOrEqual(min - 0.01);
        expect(lightness).toBeLessThanOrEqual(max + 0.01);
      }
    }
  });

  test("light themes get light tints, dark themes deep shades, black the deepest", () => {
    const [light] = adaptChromeColors(["#4a78c2"], "light");
    const [dark] = adaptChromeColors(["#4a78c2"], "dark");
    const [black] = adaptChromeColors(["#4a78c2"], "black");
    expect(hexToHsl(light).lightness).toBeGreaterThan(0.84);
    expect(hexToHsl(dark).lightness).toBeLessThan(0.3);
    expect(hexToHsl(black).lightness).toBeLessThan(0.15);
    expect(hexToHsl(black).saturation).toBeLessThan(hexToHsl(dark).saturation);
  });

  test("the hue stays the same", () => {
    const original = hexToHsl("#4a78c2").hue;
    for (const kind of KINDS) {
      const [adapted] = adaptChromeColors(["#4a78c2"], kind);
      expect(Math.abs(hexToHsl(adapted).hue - original)).toBeLessThan(4);
    }
  });

  test("grey stays grey", () => {
    for (const kind of KINDS) {
      const { saturation } = hexToHsl(adaptChromeColors(["#808080"], kind)[0]);
      expect(saturation).toBe(0);
    }
  });

  test("order of light to dark inside a gradient is kept", () => {
    for (const kind of KINDS) {
      const [bright, deep] = adaptChromeColors(["#e0e0ff", "#202060"], kind);
      expect(hexToHsl(bright).lightness).toBeGreaterThan(hexToHsl(deep).lightness);
    }
  });

  test("count of colors is kept", () => {
    expect(adaptChromeColors(["#111111", "#222222", "#333333"], "dark")).toHaveLength(3);
  });
});

describe("appThemeKind", () => {
  test("maps every app theme", () => {
    expect(appThemeKind("light")).toBe("light");
    expect(appThemeKind("paper")).toBe("light");
    expect(appThemeKind("rose")).toBe("light");
    expect(appThemeKind("dark")).toBe("dark");
    expect(appThemeKind("nord")).toBe("dark");
    expect(appThemeKind("black")).toBe("black");
  });
});
