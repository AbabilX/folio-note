import type { DatabaseRow } from "../../../../lib/types";
import { parseCellText } from "../../model/cell-text";
import type { Column } from "../../model/field-ref";
import type { NewRowValues } from "../../model/new-row-values";
import type { CellChange } from "../../store/cell-actions";
import type { CellRange } from "./grid-cursor";

interface PasteInput {
  cells: string[][];
  rows: DatabaseRow[];
  columns: Column[];
  range: CellRange;
  today: string;
}

export interface PastePlan {
  changes: CellChange[];
  newRows: NewRowValues[];
  skipped: number;
}

function fillRange(value: string, { top, bottom, left, right }: CellRange): string[][] {
  return Array.from({ length: bottom - top + 1 }, () => Array.from({ length: right - left + 1 }, () => value));
}

export function pastePlan({ cells, rows, columns, range, today }: PasteInput): PastePlan {
  const isOneValue = cells.length === 1 && cells[0].length === 1;
  const block = isOneValue ? fillRange(cells[0][0], range) : cells;
  const plan: PastePlan = { changes: [], newRows: [], skipped: 0 };

  block.forEach((texts, down) => {
    const row = rows[range.top + down];
    const values: NewRowValues = {};
    texts.forEach((text, across) => {
      const column = columns[range.left + across];
      const value = column && parseCellText(column, text, today);
      if (!column || value === undefined || row?.node.locked) {
        if (text.trim()) plan.skipped += 1;
      } else if (row) {
        plan.changes.push({ rowId: row.node.id, ref: column.ref, value });
      } else if (value !== null) {
        values[column.ref] = value;
      }
    });
    if (Object.keys(values).length > 0) plan.newRows.push(values);
  });
  return plan;
}
