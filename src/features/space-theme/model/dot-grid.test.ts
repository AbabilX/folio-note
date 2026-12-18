import { describe, expect, test } from "bun:test";
import { luminance } from "./color-math";
import { GRID_COLUMNS, GRID_ROWS, cellColor, nearestCell } from "./dot-grid";

describe("dot grid", () => {
  test("every cell is a hex color", () => {
    for (let row = 0; row < GRID_ROWS; row++) {
      for (let column = 0; column < GRID_COLUMNS; column++) {
        expect(cellColor({ column, row })).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  test("hue changes across and lightness drops down", () => {
    expect(cellColor({ column: 0, row: 3 })).not.toBe(cellColor({ column: 6, row: 3 }));
    const top = luminance(cellColor({ column: 4, row: 0 }));
    const bottom = luminance(cellColor({ column: 4, row: GRID_ROWS - 1 }));
    expect(top).toBeGreaterThan(bottom);
  });

  test("a cell's own color maps back to that cell", () => {
    const cell = { column: 9, row: 5 };
    expect(nearestCell(cellColor(cell))).toEqual(cell);
  });
});
