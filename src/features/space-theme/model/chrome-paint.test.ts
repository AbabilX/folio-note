import { describe, expect, test } from "bun:test";
import { luminance } from "./color-math";
import { angleDegrees, chromeColors, gradientStops, textTone } from "./chrome-paint";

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

  test("dark mode deepens colors, light mode softens them", () => {
    const [dark] = chromeColors(theme("dark", ["#8080ff"]), false);
    const [light] = chromeColors(theme("light", ["#8080ff"]), true);
    expect(luminance(dark)).toBeLessThan(luminance("#8080ff"));
    expect(luminance(light)).toBeGreaterThan(luminance("#8080ff"));
  });

  test("auto follows the app theme", () => {
    expect(chromeColors(theme("auto", ["#8080ff"]), true)).toEqual(chromeColors(theme("dark", ["#8080ff"]), false));
    expect(chromeColors(theme("auto", ["#8080ff"]), false)).toEqual(chromeColors(theme("light", ["#8080ff"]), true));
  });

  test("text tone keeps contrast", () => {
    expect(textTone(["#f2eefc", "#e6e0f8"])).toBe("dark");
    expect(textTone(["#1b1d2a", "#2a2440"])).toBe("light");
    expect(textTone(["#ffff00"])).toBe("dark");
    expect(textTone(["#0000ff"])).toBe("light");
  });
});
