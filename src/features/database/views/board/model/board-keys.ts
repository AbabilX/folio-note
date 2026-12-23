import type { BoardColumnData } from "./board-columns";

export interface CardFocus {
  key: string;
  index: number;
}

type Columns = Pick<BoardColumnData, "key" | "rows">[];

export const ARROWS = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];

const sideways = (key: string) => (key === "ArrowLeft" ? -1 : key === "ArrowRight" ? 1 : 0);

export function focusAfter(columns: Columns, { key, index }: CardFocus, arrow: string): CardFocus | null {
  const at = columns.findIndex((column) => column.key === key);
  if (at < 0) return null;
  const side = sideways(arrow);
  if (side === 0) {
    const next = index + (arrow === "ArrowDown" ? 1 : -1);
    return next >= 0 && next < columns[at].rows.length ? { key, index: next } : null;
  }
  for (let place = at + side; columns[place]; place += side) {
    const count = columns[place].rows.length;
    if (count > 0) return { key: columns[place].key, index: Math.min(index, count - 1) };
  }
  return null;
}

export function moveAfter(columns: Columns, { key, index }: CardFocus, arrow: string): CardFocus | null {
  const at = columns.findIndex((column) => column.key === key);
  if (at < 0) return null;
  const side = sideways(arrow);
  if (side === 0) {
    const next = index + (arrow === "ArrowDown" ? 1 : -1);
    return next >= 0 && next < columns[at].rows.length ? { key, index: next } : null;
  }
  const target = columns[at + side];
  return target ? { key: target.key, index: Math.min(index, target.rows.length) } : null;
}
