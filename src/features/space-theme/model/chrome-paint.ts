import { adaptChromeColors, type ThemeKind } from "./adapt-colors";
import { contrastRatio, mixHex } from "./color-math";
import { DEFAULT_SPACE_THEME, type SpaceTheme } from "./space-theme";

export type TextTone = "light" | "dark";

export const INKS: Record<TextTone, { text: string; mutedAmount: number }> = {
  dark: { text: "#1e2130", mutedAmount: 0.55 },
  light: { text: "#f3f4fa", mutedAmount: 0.62 },
};

const SOFT_WHITE = "#ffffff";
const DARK_THEME_SIDEBAR = ["#23273b", "#2e2a45"];
const BLACK_THEME_SIDEBAR = ["#000000"];

function isDefaultLook(theme: SpaceTheme) {
  return theme.colors.join() === DEFAULT_SPACE_THEME.colors.join();
}

function paintKind(mode: SpaceTheme["mode"], appKind: ThemeKind): ThemeKind {
  if (mode === "auto") return appKind;
  if (mode === "light") return "light";
  return appKind === "black" ? "black" : "dark";
}

export function chromeColors(theme: SpaceTheme, appKind: ThemeKind) {
  const kind = paintKind(theme.mode, appKind);
  if (!isDefaultLook(theme)) return adaptChromeColors(theme.colors, kind);
  if (kind === "black") return BLACK_THEME_SIDEBAR;
  if (kind === "dark") return DARK_THEME_SIDEBAR;
  return theme.colors.map((color) => mixHex(color, SOFT_WHITE, 0.3));
}

export function gradientStops(colors: string[]): [string, string, string] {
  const [first, second = first, third] = colors;
  if (third) return [first, second, third];
  return [first, mixHex(first, second, 0.5), second];
}

export function angleDegrees(angle: number) {
  return Math.round(angle * 360);
}

function weakestContrast(colors: string[], ink: string) {
  return Math.min(...colors.map((color) => contrastRatio(ink, color)));
}

export function textTone(colors: string[]): TextTone {
  return weakestContrast(colors, INKS.dark.text) >= weakestContrast(colors, INKS.light.text) ? "dark" : "light";
}
