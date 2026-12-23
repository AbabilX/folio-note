import type { DatabaseRow } from "../../../lib/types";
import { hasEditor } from "../cells/editors";
import { cellText } from "../model/cell-text";
import { findColumn, type Column } from "../model/field-ref";
import { rawCell, useDatabaseStore } from "../store";
import type { CellRange, CellSpot } from "./model/grid-cursor";
import { pastePlan } from "./model/paste-plan";
import { parseTsv, toTsv } from "./model/tsv";
import { pasteCells } from "./paste-cells";

interface TableEditsInput {
  databaseId: number;
  rows: DatabaseRow[];
  columns: Column[];
  range: CellRange | null;
  today: string;
}

export function useTableEdits({ databaseId, rows, columns, range, today }: TableEditsInput) {
  const store = useDatabaseStore.getState();
  const rowOf = (rowId: number) => rows.find((row) => row.node.id === rowId);

  function selected() {
    if (!range) return { rows: [], columns: [] };
    return { rows: rows.slice(range.top, range.bottom + 1), columns: columns.slice(range.left, range.right + 1) };
  }

  function canEdit({ rowId, ref }: CellSpot): boolean {
    const column = findColumn(columns, ref);
    return column !== undefined && hasEditor(column.kind) && rowOf(rowId)?.node.locked === false;
  }

  function toggle({ rowId, ref }: CellSpot) {
    const row = rowOf(rowId);
    if (row && !row.node.locked) store.setCell(databaseId, rowId, ref, rawCell(row, ref) === "1" ? null : "1");
  }

  function clear() {
    const cells = selected();
    const changes = cells.rows
      .filter((row) => !row.node.locked)
      .flatMap((row) => cells.columns.filter(({ kind }) => kind !== "edited").map(({ ref }) => ({ rowId: row.node.id, ref, value: ref === "title" ? "" : null })));
    if (changes.length > 0) store.setCells(databaseId, changes);
  }

  function copy(): string | null {
    const cells = selected();
    return cells.rows.length > 0 ? toTsv(cells.rows.map((row) => cells.columns.map((column) => cellText(row, column)))) : null;
  }

  function paste(text: string) {
    if (range) void pasteCells(databaseId, pastePlan({ cells: parseTsv(text), rows, columns, range, today }));
  }

  return { canEdit, toggle, clear, copy, paste };
}
