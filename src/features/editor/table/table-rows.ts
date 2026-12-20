import { TextSelection, type EditorState } from "@tiptap/pm/state";
import { moveTableRow, selectedRect, isInTable, TableMap } from "@tiptap/pm/tables";
import type { ChainedCommands } from "@tiptap/react";

function rowIsHeader(state: EditorState, row: number): boolean {
  const { table } = selectedRect(state);
  return table.child(row).childCount > 0 && table.child(row).children.every((cell) => cell.type.name === "tableHeader");
}

export function canMoveRow(state: EditorState, direction: 1 | -1): boolean {
  if (!isInTable(state)) return false;
  const { top, bottom, map } = selectedRect(state);
  if (bottom - top !== 1) return false;
  const target = top + direction;
  if (target < 0 || target >= map.height) return false;
  return !rowIsHeader(state, top) && !rowIsHeader(state, target);
}

export function moveRow(chain: ChainedCommands, direction: 1 | -1): ChainedCommands {
  return chain.command(({ state, tr, dispatch }) => {
    if (!canMoveRow(state, direction)) return false;
    const { top, left, tableStart } = selectedRect(state);
    const target = top + direction;
    if (!dispatch) return true;
    moveTableRow({ from: top, to: target, select: false })(state, (moved) => moved.steps.forEach((step) => tr.step(step)));
    const table = tr.doc.resolve(tableStart).node();
    const cellPos = tableStart + TableMap.get(table).positionAt(target, left, table);
    const cell = tr.doc.nodeAt(cellPos)!;
    tr.setSelection(TextSelection.near(tr.doc.resolve(cellPos + cell.nodeSize - 1), -1)).scrollIntoView();
    return true;
  });
}
