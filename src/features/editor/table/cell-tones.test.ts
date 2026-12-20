import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { COLOR_NAMES } from "../text-color/color-names";

const css = readFileSync(new URL("./table.css", import.meta.url), "utf8");
const THEMES = [
  { name: "paper", selector: ":root", surface: "#fbf6ec", text: "#3b2f22" },
  { name: "dark", selector: 'html[data-theme="dark"]', surface: "#1f2126", text: "#e8eaef" },
  { name: "black", selector: 'html[data-theme="black"]', surface: "#000000", text: "#f2f2f2" },
];

type Rgb = number[];
const rgb = (hex: string): Rgb => [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
const mix = (color: Rgb, page: Rgb, amount: number) => color.map((value, index) => value * amount + page[index] * (1 - amount));
const linear = (value: number) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
const luminance = (color: Rgb) => { const [r, g, b] = color.map(linear); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: Rgb, b: Rgb) => { const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (high + 0.05) / (low + 0.05); };

function lab(color: Rgb): number[] {
  const [r, g, b] = color.map(linear);
  const f = (value: number) => (value > 0.008856 ? Math.cbrt(value) : 7.787 * value + 16 / 116);
  const x = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const distance = (a: Rgb, b: Rgb) => Math.hypot(...lab(a).map((value, index) => value - lab(b)[index]));

function variable(selector: string, name: string): string | undefined {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return undefined;
  const block = css.slice(start, css.indexOf("}", start));
  return block.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1].trim();
}

describe("table cell background tones", () => {
  for (const theme of THEMES) {
    test(`${theme.name}: all eight tones are readable and easy to tell apart`, () => {
      const strength = parseFloat(variable(theme.selector, "cell-strength") ?? variable(":root", "cell-strength")!) / 100;
      const page = rgb(theme.surface);
      const cells = COLOR_NAMES.map((color) => mix(rgb(variable(":root", `cell-${color}`)!), page, strength));
      for (const cell of cells) {
        expect(contrast(cell, rgb(theme.text))).toBeGreaterThanOrEqual(7);
        expect(distance(cell, page)).toBeGreaterThanOrEqual(10);
      }
      cells.forEach((a, i) => cells.slice(i + 1).forEach((b) => expect(distance(a, b)).toBeGreaterThanOrEqual(10)));
    });
  }
});
