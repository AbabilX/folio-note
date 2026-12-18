import { GRID_COLUMNS, cellColor, clampCell, nearestCell } from "./dot-grid";
import { MAX_COLORS, type SpaceTheme } from "./space-theme";

const NEIGHBOR_STEP = 3;

export function addColor(theme: SpaceTheme): SpaceTheme {
  if (theme.colors.length >= MAX_COLORS) return theme;
  const last = nearestCell(theme.colors[theme.colors.length - 1]);
  const next = clampCell({ column: (last.column + NEIGHBOR_STEP) % GRID_COLUMNS, row: last.row });
  return { ...theme, colors: [...theme.colors, cellColor(next)] };
}

export function removeColor(theme: SpaceTheme): SpaceTheme {
  if (theme.colors.length <= 1) return theme;
  return { ...theme, colors: theme.colors.slice(0, -1) };
}

export function setColor(theme: SpaceTheme, index: number, color: string): SpaceTheme {
  return { ...theme, colors: theme.colors.map((current, at) => (at === index ? color : current)) };
}

export function withPreset(theme: SpaceTheme, preset: { colors: string[] }): SpaceTheme {
  return { ...theme, colors: [...preset.colors] };
}

export function appendColor(theme: SpaceTheme, color: string): SpaceTheme {
  if (theme.colors.length >= MAX_COLORS) return theme;
  return { ...theme, colors: [...theme.colors, color] };
}

export function removeColorAt(theme: SpaceTheme, index: number): SpaceTheme {
  if (theme.colors.length <= 1) return theme;
  return { ...theme, colors: theme.colors.filter((_, at) => at !== index) };
}

export function cycleColors(theme: SpaceTheme): SpaceTheme {
  const [first, ...rest] = theme.colors;
  return { ...theme, colors: [...rest, first] };
}
