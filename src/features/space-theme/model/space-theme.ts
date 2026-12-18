export type ThemeMode = "auto" | "light" | "dark";

export interface SpaceTheme {
  mode: ThemeMode;
  colors: string[];
  grain: number;
  angle: number;
}

export const MAX_COLORS = 3;
export const THEME_MODES: ThemeMode[] = ["auto", "light", "dark"];

export const DEFAULT_SPACE_THEME: SpaceTheme = {
  mode: "auto",
  colors: ["#cfc6f2", "#ead9f2"],
  grain: 0.15,
  angle: 0.45,
};

const HEX_COLOR = /^#[0-9a-f]{6}$/i;

function unitNumber(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function isMode(value: unknown): value is ThemeMode {
  return THEME_MODES.includes(value as ThemeMode);
}

function readJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function parseSpaceTheme(raw: string): SpaceTheme {
  const stored = readJson(raw) as Record<string, unknown> | null;
  if (!stored || typeof stored !== "object") return DEFAULT_SPACE_THEME;
  const colors = stored.colors;
  if (!isMode(stored.mode) || !Array.isArray(colors)) return DEFAULT_SPACE_THEME;
  if (colors.length < 1 || colors.length > MAX_COLORS) return DEFAULT_SPACE_THEME;
  if (!colors.every((color) => typeof color === "string" && HEX_COLOR.test(color))) return DEFAULT_SPACE_THEME;
  return {
    mode: stored.mode,
    colors: colors.map((color: string) => color.toLowerCase()),
    grain: unitNumber(stored.grain),
    angle: unitNumber(stored.angle),
  };
}
