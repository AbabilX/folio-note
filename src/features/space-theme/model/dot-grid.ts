import { colorDistance, hslToHex } from "./color-math";

export const GRID_COLUMNS = 18;
export const GRID_ROWS = 10;

export interface GridCell {
  column: number;
  row: number;
}

export function cellColor({ column, row }: GridCell) {
  const hue = (column / GRID_COLUMNS) * 360;
  const depth = row / (GRID_ROWS - 1);
  const lightness = 0.9 - depth * 0.66;
  const saturation = 0.45 + Math.sin(depth * Math.PI) * 0.4;
  return hslToHex(hue, saturation, lightness);
}

export function nearestCell(color: string): GridCell {
  let best: GridCell = { column: 0, row: 0 };
  let bestDistance = Infinity;
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let column = 0; column < GRID_COLUMNS; column++) {
      const distance = colorDistance(color, cellColor({ column, row }));
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { column, row };
      }
    }
  }
  return best;
}

export function clampCell({ column, row }: GridCell): GridCell {
  return {
    column: Math.max(0, Math.min(GRID_COLUMNS - 1, column)),
    row: Math.max(0, Math.min(GRID_ROWS - 1, row)),
  };
}
