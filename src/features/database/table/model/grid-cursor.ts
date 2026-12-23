import type { FieldRef } from "../../model/field-ref";

export interface CellSpot {
  rowId: number;
  ref: FieldRef;
}

export interface Position {
  row: number;
  column: number;
}

export interface GridShape {
  rowIds: number[];
  refs: FieldRef[];
}

export interface CellRange {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export function positionOf({ rowIds, refs }: GridShape, spot: CellSpot | null): Position | null {
  if (!spot) return null;
  const row = rowIds.indexOf(spot.rowId);
  const column = refs.indexOf(spot.ref);
  return row < 0 || column < 0 ? null : { row, column };
}

const within = (index: number, count: number) => Math.min(count - 1, Math.max(0, index));

export function spotNear({ rowIds, refs }: GridShape, { row, column }: Position): CellSpot | null {
  if (rowIds.length === 0 || refs.length === 0) return null;
  return { rowId: rowIds[within(row, rowIds.length)], ref: refs[within(column, refs.length)] };
}

export function step(shape: GridShape, from: CellSpot | null, rows: number, columns: number): CellSpot | null {
  const start = positionOf(shape, from);
  return spotNear(shape, start ? { row: start.row + rows, column: start.column + columns } : { row: 0, column: 0 });
}

export function nextInReading(shape: GridShape, from: CellSpot | null, direction: 1 | -1): CellSpot | null {
  const start = positionOf(shape, from);
  if (!start) return null;
  const width = shape.refs.length;
  const cell = start.row * width + start.column + direction;
  if (cell < 0 || cell >= shape.rowIds.length * width) return null;
  return spotNear(shape, { row: Math.floor(cell / width), column: cell % width });
}

export function rangeBetween(shape: GridShape, anchor: CellSpot | null, active: CellSpot | null): CellRange | null {
  const to = positionOf(shape, active);
  if (!to) return null;
  const from = positionOf(shape, anchor) ?? to;
  return {
    top: Math.min(from.row, to.row),
    bottom: Math.max(from.row, to.row),
    left: Math.min(from.column, to.column),
    right: Math.max(from.column, to.column),
  };
}
