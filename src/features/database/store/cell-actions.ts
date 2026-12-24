import type { PropertiesChange } from "../../../lib/types";
import type { FieldRef } from "../model/field-ref";
import { isCellValue, patchCells, rawCell, stillHolds, writeCell } from "./cell-value";
import type { DatabaseEntry, Lookup } from "./database-entry";
import type { CellEdit } from "./edit-history";
import type { StoreDeps } from "./store-deps";

export interface CellChange {
  rowId: number;
  ref: FieldRef;
  value: string | null;
}

const NEWER_KEPT = "A cell was changed after your edit. The newer value was kept";

const rowsById = (entry: DatabaseEntry) => new Map(entry.session.shown()?.rows.map((row) => [row.node.id, row]));

function propertyCells(rowId: number, { tags, status, date, url }: PropertiesChange): CellChange[] {
  const cells: CellChange[] = [];
  if (tags !== undefined) cells.push({ rowId, ref: "tags", value: tags.length ? JSON.stringify(tags) : null });
  if (status !== undefined) cells.push({ rowId, ref: "status", value: status || null });
  if (date !== undefined) cells.push({ rowId, ref: "date", value: date || null });
  if (url !== undefined) cells.push({ rowId, ref: "url", value: url || null });
  return cells;
}

export function createCellActions(entryOf: Lookup, deps: StoreDeps) {
  function send(entry: DatabaseEntry, edits: CellEdit[], direction: "forward" | "back") {
    const moves = edits.map((edit) => {
      const [from, to] = direction === "forward" ? [edit.before, edit.after] : [edit.after, edit.before];
      return { edit, rowId: edit.rowId, ref: edit.ref, from, to };
    });
    const refused: CellEdit[] = [];

    async function writeAll() {
      const rows = rowsById(entry);
      let problem: unknown;
      for (const { edit, ...move } of moves) {
        try {
          await writeCell(deps, { ...move, icon: rows.get(move.rowId)?.node.icon ?? "" });
        } catch (error) {
          problem = error;
          refused.push(edit);
        }
      }
      if (refused.length > 0) throw problem;
    }

    void entry.session.run({
      patch: patchCells(moves),
      write: writeAll,
      onFail: () => {
        refused.forEach(entry.history.discard);
        entry.showHistory();
      },
    });
  }

  function setCells(databaseId: number, changes: CellChange[]) {
    const entry = entryOf(databaseId);
    const rows = rowsById(entry);
    const step = changes.flatMap(({ rowId, ref, value }) => {
      const row = rows.get(rowId);
      if (!row || !isCellValue(ref, value)) return [];
      const before = rawCell(row, ref);
      return before === value ? [] : [{ rowId, ref, before, after: value }];
    });
    if (step.length === 0) return;
    entry.history.push(step);
    entry.showHistory();
    send(entry, step, "forward");
  }

  function replay(entry: DatabaseEntry, step: CellEdit[] | null, direction: "forward" | "back") {
    const rows = rowsById(entry);
    const isNewer = ({ rowId, ref, before, after }: CellEdit) => {
      const row = rows.get(rowId);
      return row !== undefined && !stillHolds(row, ref, direction === "forward" ? before : after);
    };
    const newer = step?.filter(isNewer) ?? [];
    const edits = step?.filter((edit) => !newer.includes(edit)) ?? [];
    newer.forEach(entry.history.discard);
    entry.showHistory();
    if (newer.length > 0) deps.onError(NEWER_KEPT);
    if (edits.length > 0) send(entry, edits, direction);
  }

  return {
    setCells,
    setCell: (databaseId: number, rowId: number, ref: FieldRef, value: string | null) => setCells(databaseId, [{ rowId, ref, value }]),
    setProperties: (databaseId: number, rowId: number, change: PropertiesChange) => setCells(databaseId, propertyCells(rowId, change)),
    undo: (databaseId: number) => {
      const entry = entryOf(databaseId);
      replay(entry, entry.history.undo()?.reverse() ?? null, "back");
    },
    redo: (databaseId: number) => {
      const entry = entryOf(databaseId);
      replay(entry, entry.history.redo(), "forward");
    },
  };
}
