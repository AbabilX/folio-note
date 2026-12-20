import { describe, expect, test } from "bun:test";
import { adaptChromeColors } from "./adapt-colors";
import { INKS, angleDegrees, chromeColors, gradientStops, textTone } from "./chrome-paint";
import { contrastRatio, hslToHex, luminance, mixHex } from "./color-math";
import { DEFAULT_SPACE_THEME } from "./space-theme";

const theme = (mode: "auto" | "light" | "dark", colors: string[]) => ({ mode, colors, grain: 0, angle: 0.5 });

describe("chrome paint", () => {
  test("gradient always has three stops", () => {
    expect(gradientStops(["#111111"])).toEqual(["#111111", "#111111", "#111111"]);
    expect(gradientStops(["#111111", "#222222"])).toEqual(["#111111", "#1a1a1a", "#222222"]);
    expect(gradientStops(["#111111", "#222222", "#333333"])).toEqual(["#111111", "#222222", "#333333"]);
  });

  test("angle maps 0..1 to degrees", () => {
    expect(angleDegrees(0)).toBe(0);
    expect(angleDegrees(0.5)).toBe(180);
  });

  test("default colors are pure black on the Black theme", () => {
    expect(chromeColors({ ...DEFAULT_SPACE_THEME }, "black")).toEqual(["#000000"]);
  });

  test("default colors follow the Dark theme's own sidebar, not the lavender", () => {
    expect(chromeColors({ ...DEFAULT_SPACE_THEME }, "dark")).toEqual(["#23273b", "#2e2a45"]);
  });

  test("a forced dark mode on the default look also follows the theme", () => {
    expect(chromeColors({ ...DEFAULT_SPACE_THEME, mode: "dark" }, "light")).toEqual(["#23273b", "#2e2a45"]);
  });

  test("default colors keep the old soft look on light themes", () => {
    const [light] = chromeColors({ ...DEFAULT_SPACE_THEME }, "light");
    expect(light).toBe(mixHex(DEFAULT_SPACE_THEME.colors[0], "#ffffff", 0.3));
  });

  test("custom colors on the Dark theme are still the user's colors", () => {
    const custom = chromeColors(theme("auto", ["#8080ff"]), "dark");
    expect(custom).toEqual(adaptChromeColors(["#8080ff"], "dark"));
    expect(custom).not.toEqual(["#23273b", "#2e2a45"]);
  });

  test("custom colors follow the app theme in auto mode", () => {
    for (const kind of ["light", "dark", "black"] as const) {
      expect(chromeColors(theme("auto", ["#8080ff"]), kind)).toEqual(adaptChromeColors(["#8080ff"], kind));
    }
  });

  test("a forced mode wins over the app theme", () => {
    expect(chromeColors(theme("light", ["#8080ff"]), "black")).toEqual(adaptChromeColors(["#8080ff"], "light"));
    expect(chromeColors(theme("dark", ["#8080ff"]), "light")).toEqual(adaptChromeColors(["#8080ff"], "dark"));
    expect(chromeColors(theme("dark", ["#8080ff"]), "black")).toEqual(adaptChromeColors(["#8080ff"], "black"));
  });

  test("same stored colors look different per theme", () => {
    const light = chromeColors(theme("auto", ["#8080ff"]), "light");
    const dark = chromeColors(theme("auto", ["#8080ff"]), "dark");
    expect(luminance(light[0])).toBeGreaterThan(luminance(dark[0]));
  });

  test("text keeps 4.5:1 contrast on every theme kind", () => {
    for (const kind of ["light", "dark", "black"] as const) {
      for (let hue = 0; hue < 360; hue += 15) {
        for (const saturation of [0.2, 0.6, 1]) {
          for (const lightness of [0.1, 0.5, 0.9]) {
            const colors = chromeColors(theme("auto", [hslToHex(hue, saturation, lightness)]), kind);
            const ink = INKS[textTone(colors)];
            expect(contrastRatio(ink.text, colors[0])).toBeGreaterThanOrEqual(4.5);
            expect(contrastRatio(mixHex(colors[0], ink.text, ink.mutedAmount), colors[0])).toBeGreaterThanOrEqual(3);
          }
        }
      }
    }
  });

  test("text tone keeps contrast", () => {
    expect(textTone(["#f2eefc", "#e6e0f8"])).toBe("dark");
    expect(textTone(["#1b1d2a", "#2a2440"])).toBe("light");
    expect(textTone(["#ffff00"])).toBe("dark");
    expect(textTone(["#0000ff"])).toBe("light");
  });
});
