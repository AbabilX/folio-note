import { luminance, mixHex } from "./color-math";
import type { SpaceTheme } from "./space-theme";

export type TextTone = "light" | "dark";

const SOFT_WHITE = "#ffffff";
const DEEP_NIGHT = "#14151c";
const DARK_TEXT_ABOVE = 0.22;

export function chromeColors(theme: SpaceTheme, appIsDark: boolean) {
  const wantsDark = theme.mode === "dark" || (theme.mode === "auto" && appIsDark);
  return theme.colors.map((color) => (wantsDark ? mixHex(color, DEEP_NIGHT, 0.6) : mixHex(color, SOFT_WHITE, 0.3)));
}

export function gradientStops(colors: string[]): [string, string, string] {
  const [first, second = first, third] = colors;
  if (third) return [first, second, third];
  return [first, mixHex(first, second, 0.5), second];
}

export function angleDegrees(angle: number) {
  return Math.round(angle * 360);
}

export function textTone(colors: string[]): TextTone {
  const average = colors.reduce((sum, color) => sum + luminance(color), 0) / colors.length;
  return average > DARK_TEXT_ABOVE ? "dark" : "light";
}
