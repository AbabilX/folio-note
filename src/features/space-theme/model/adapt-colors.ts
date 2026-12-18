import { isDarkTheme, type ThemeId } from "../../settings/model/theme";
import { hexToHsl, hslToHex } from "./color-math";

export type ThemeKind = "light" | "dark" | "black";

interface KindLook {
  min: number;
  max: number;
  saturationScale: number;
  maxSaturation: number;
}

export const LIGHTNESS_RANGES: Record<ThemeKind, KindLook> = {
  light: { min: 0.85, max: 0.94, saturationScale: 1, maxSaturation: 0.9 },
  dark: { min: 0.14, max: 0.25, saturationScale: 1, maxSaturation: 0.7 },
  black: { min: 0.06, max: 0.14, saturationScale: 0.5, maxSaturation: 0.35 },
};

export function appThemeKind(theme: ThemeId): ThemeKind {
  if (theme === "black") return "black";
  return isDarkTheme(theme) ? "dark" : "light";
}

function adaptColor(color: string, look: KindLook) {
  const { hue, saturation, lightness } = hexToHsl(color);
  const newLightness = look.min + lightness * (look.max - look.min);
  const newSaturation = Math.min(look.maxSaturation, saturation * look.saturationScale);
  return hslToHex(hue, newSaturation, newLightness);
}

export function adaptChromeColors(colors: string[], kind: ThemeKind) {
  return colors.map((color) => adaptColor(color, LIGHTNESS_RANGES[kind]));
}
