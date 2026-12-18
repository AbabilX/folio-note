import type { ThemeKind } from "./adapt-colors";
import { angleDegrees, chromeColors, gradientStops, textTone, type TextTone } from "./chrome-paint";
import type { SpaceTheme } from "./space-theme";

const MAX_GRAIN_OPACITY = 0.32;

export interface ChromeStyle {
  variables: Record<string, string>;
  tone: TextTone;
}

export function grainImage(grain: number) {
  const opacity = Math.round(grain * MAX_GRAIN_OPACITY * 100) / 100;
  if (opacity <= 0) return "none";
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'>" +
    "<filter id='grain'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/>" +
    "<feColorMatrix values='0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 1.4 -0.2'/></filter>" +
    `<rect width='100%' height='100%' filter='url(#grain)' opacity='${opacity}'/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

export function chromeStyle(theme: SpaceTheme, appKind: ThemeKind): ChromeStyle {
  const colors = chromeColors(theme, appKind);
  const [first, second, third] = gradientStops(colors);
  return {
    variables: {
      "--chrome-1": first,
      "--chrome-2": second,
      "--chrome-3": third,
      "--chrome-angle": `${angleDegrees(theme.angle)}deg`,
      "--chrome-grain": grainImage(theme.grain),
    },
    tone: textTone(colors),
  };
}
