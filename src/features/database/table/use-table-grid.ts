import { useMemo, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { flushSync } from "react-dom";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import type { DatabaseRow } from "../../../lib/types";
import type { EditStep } from "../cells/editors";
import { findColumn, type Column, type FieldRef } from "../model/field-ref";
import { openRowBeside } from "../rows/row-actions";
import { useDatabaseStore } from "../store";
import { actionAt, rowIdAt, spotAt } from "./cell-dom";
import { nextInReading, spotNear, step, type CellSpot, type GridShape } from "./model/grid-cursor";
import { gridCommand } from "./model/grid-keys";
import { runGridCommand, type GridActions } from "./run-grid-command";
import { focusHeader } from "./table-header";
import { useCellCursor } from "./use-cell-cursor";
import { useGridClipboard } from "./use-grid-clipboard";
import { useTableEdits } from "./use-table-edits";

interface TableGridInput {
  databaseId: number;
  gridRef: RefObject<HTMLElement | null>;
  rows: DatabaseRow[];
  columns: Column[];
  today: string;
}

const isTypingField = (target: EventTarget) => (target as Element).closest("textarea, input") !== null;

export function useTableGrid({ databaseId, gridRef, rows, columns, today }: TableGridInput) {
  const shape: GridShape = useMemo(() => ({ rowIds: rows.map((row) => row.node.id), refs: columns.map((column) => column.ref) }), [rows, columns]);
  const cursor = useCellCursor(shape);
  const { active, range } = cursor;
  const edits = useTableEdits({ databaseId, rows, columns, range, today });
  const [rowMenu, setRowMenu] = useState<{ rowId: number; at: PopupAnchor } | null>(null);
  useGridClipboard(gridRef, edits);

  const focusGrid = () => gridRef.current?.focus({ preventScroll: true });

  function startEditing(spot: CellSpot, draft: string | null) {
    if (edits.canEdit(spot)) flushSync(() => cursor.edit(spot, draft));
    else cursor.select(spot);
  }

  function finishEditing(spot: CellSpot, next: EditStep) {
    if (next === "leave") return cursor.stopEditing(spot);
    const sideways = next === "right" ? 1 : -1;
    const target = next === "stay" ? spot : next === "down" ? step(shape, spot, 1, 0) : nextInReading(shape, spot, sideways);
    cursor.select(target ?? spot);
    focusGrid();
  }

  function enterFromHeader(ref: FieldRef) {
    if (shape.rowIds.length === 0) return;
    cursor.select({ rowId: shape.rowIds[0], ref });
    focusGrid();
  }

  function openRow(rowId: number) {
    const row = rows.find(({ node }) => node.id === rowId);
    if (row) openRowBeside(row);
  }

  const actions: GridActions = {
    select: cursor.select,
    selectAll: () => cursor.selectBetween(spotNear(shape, { row: 0, column: 0 }), spotNear(shape, { row: Infinity, column: Infinity })),
    startEditing,
    toggle: edits.toggle,
    clearCells: edits.clear,
    openRow,
    focusHeader: (ref) => focusHeader(gridRef.current, ref),
    undo: () => useDatabaseStore.getState().undo(databaseId),
    redo: () => useDatabaseStore.getState().redo(databaseId),
  };

  function onKeyDown(event: KeyboardEvent) {
    if (event.target !== event.currentTarget) return;
    const command = gridCommand(event.nativeEvent, IS_MAC);
    const isRange = range !== null && (range.top !== range.bottom || range.left !== range.right);
    if (!command || !runGridCommand(command, { active, isRange, shape, columns, actions })) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onClick(event: MouseEvent) {
    const spot = spotAt(event.target);
    if (!spot || isTypingField(event.target)) return;
    const action = actionAt(event.target);
    if (action === "open") return openRow(spot.rowId);
    if (action === "menu") {
      focusGrid();
      const { left, top, height } = (event.target as Element).getBoundingClientRect();
      return setRowMenu({ rowId: spot.rowId, at: { x: left, y: top, height: height + 4 } });
    }
    if (event.shiftKey) return cursor.select(spot, true);
    if (findColumn(columns, spot.ref)?.kind !== "checkbox") return startEditing(spot, null);
    cursor.select(spot);
    edits.toggle(spot);
  }

  function onContextMenu(event: MouseEvent) {
    const rowId = rowIdAt(event.target);
    if (rowId === null || isTypingField(event.target)) return;
    event.preventDefault();
    event.stopPropagation();
    setRowMenu({ rowId, at: { x: event.clientX, y: event.clientY } });
  }

  function onFocus(event: FocusEvent) {
    if (event.target !== event.currentTarget) return;
    window.getSelection()?.removeAllRanges();
    if (!active && event.currentTarget.matches(":focus-visible")) cursor.select(spotNear(shape, { row: 0, column: 0 }));
  }

  return { cursor, shape, rowMenu, closeRowMenu: () => setRowMenu(null), finishEditing, enterFromHeader, gridProps: { onKeyDown, onClick, onContextMenu, onFocus } };
}
