import { TableMap } from "@tiptap/pm/tables";
import { Selection, TextSelection, type EditorState } from "@tiptap/pm/state";

const CELL_TYPES = ["tableCell", "tableHeader"];

export function isPlainCellLine(state: EditorState): boolean {
  const { $from, empty } = state.selection;
  if (!empty || $from.parent.type.name !== "paragraph") return false;
  return $from.depth >= 2 && CELL_TYPES.includes($from.node($from.depth - 1).type.name);
}

export function cellBelowSelection(state: EditorState): Selection | null {
  if (!isPlainCellLine(state)) return null;
  const { $from } = state.selection;
  const cellDepth = $from.depth - 1;
  const table = $from.node(cellDepth - 2);
  if (table.type.name !== "table") return null;
  const map = TableMap.get(table);
  const tableStart = $from.start(cellDepth - 2);
  const cell = map.findCell($from.before(cellDepth) - tableStart);
  if (cell.bottom >= map.height) return null;
  const below = tableStart + map.map[cell.bottom * map.width + cell.left];
  return TextSelection.near(state.doc.resolve(below + 1));
}
