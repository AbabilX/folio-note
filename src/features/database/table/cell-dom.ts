import type { FieldRef } from "../model/field-ref";
import type { CellSpot } from "./model/grid-cursor";

export type CellAction = "open" | "menu";

export function cellId(gridId: string, rowId: number, ref: FieldRef): string {
  return `${gridId}-${rowId}-${ref}`;
}

export function rowIdAt(target: EventTarget | null): number | null {
  const row = (target as Element | null)?.closest?.<HTMLElement>("[data-row]");
  return row ? Number(row.dataset.row) : null;
}

export function spotAt(target: EventTarget | null): CellSpot | null {
  const rowId = rowIdAt(target);
  const cell = (target as Element | null)?.closest?.<HTMLElement>("[data-ref]");
  return rowId !== null && cell ? { rowId, ref: cell.dataset.ref as FieldRef } : null;
}

export function actionAt(target: EventTarget | null): CellAction | null {
  const button = (target as Element | null)?.closest?.<HTMLElement>("[data-action]");
  return (button?.dataset.action as CellAction | undefined) ?? null;
}
