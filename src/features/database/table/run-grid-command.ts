import { findColumn, type Column, type FieldRef } from "../model/field-ref";
import { nextInReading, positionOf, step, type CellSpot, type GridShape } from "./model/grid-cursor";
import type { GridCommand } from "./model/grid-keys";

export interface GridActions {
  select: (spot: CellSpot | null, extend?: boolean) => void;
  selectAll: () => void;
  startEditing: (spot: CellSpot, draft: string | null) => void;
  toggle: (spot: CellSpot) => void;
  clearCells: () => void;
  openRow: (rowId: number) => void;
  focusHeader: (ref: FieldRef) => void;
  undo: () => void;
  redo: () => void;
}

interface GridState {
  active: CellSpot | null;
  isRange: boolean;
  shape: GridShape;
  columns: Column[];
  actions: GridActions;
}

function move(command: Extract<GridCommand, { type: "move" }>, { active, shape, actions }: GridState) {
  const isOnFirstRow = active !== null && positionOf(shape, active)?.row === 0;
  if (isOnFirstRow && command.rows === -1 && !command.extend) return actions.focusHeader(active.ref);
  actions.select(step(shape, active, command.rows, command.columns), command.extend);
}

function edit(active: CellSpot, draft: string | null, { columns, actions }: GridState) {
  const isCheckbox = findColumn(columns, active.ref)?.kind === "checkbox";
  if (!isCheckbox) return actions.startEditing(active, draft);
  if (draft === null) actions.toggle(active);
}

export function runGridCommand(command: GridCommand, state: GridState): boolean {
  const { active, isRange, shape, actions } = state;
  if (command.type === "move") move(command, state);
  if (command.type === "undo") actions.undo();
  if (command.type === "redo") actions.redo();
  if (command.type === "select-all") actions.selectAll();
  if (["move", "undo", "redo", "select-all"].includes(command.type)) return true;
  if (!active) return false;

  switch (command.type) {
    case "tab": {
      const next = nextInReading(shape, active, command.direction);
      if (next) actions.select(next);
      return next !== null;
    }
    case "edit":
      edit(active, command.draft, state);
      return true;
    case "space":
      edit(active, null, state);
      return true;
    case "compose":
      edit(active, "", state);
      return false;
    case "escape":
      actions.select(isRange ? active : null);
      return true;
    case "clear":
      actions.clearCells();
      return true;
    case "open":
      actions.openRow(active.rowId);
      return true;
  }
  return false;
}
