import { Fragment, Slice, type Node as ProseMirrorNode, type Schema } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import { CellSelection, selectedRect, type TableRect } from "@tiptap/pm/tables";

function fitRows(rows: string[][], width: number, height: number): string[][] {
  return Array.from({ length: height }, (_, row) => Array.from({ length: width }, (_, column) => rows[row % rows.length][column % rows[0].length]));
}

function existingCell(rect: TableRect, row: number, column: number): ProseMirrorNode | null {
  const { map, table } = rect;
  if (row >= map.height || column >= map.width) return null;
  return table.nodeAt(map.map[row * map.width + column]);
}

function keptAttrs(target: ProseMirrorNode) {
  const colwidth = target.attrs.colspan === 1 ? target.attrs.colwidth : null;
  return { ...target.attrs, colspan: 1, rowspan: 1, colwidth };
}

function filledCell(schema: Schema, text: string, target: ProseMirrorNode | null): ProseMirrorNode {
  const lines = text.split("\n").map((line) => schema.nodes.paragraph.create(null, line ? schema.text(line) : null));
  if (!target) return schema.nodes.tableCell.create(null, lines);
  return target.type.create(keptAttrs(target), lines);
}

export function sliceForCells(state: EditorState, rows: string[][]): Slice {
  const rect = selectedRect(state);
  const isRange = state.selection instanceof CellSelection;
  const grid = isRange ? fitRows(rows, rect.right - rect.left, rect.bottom - rect.top) : rows;
  const { schema } = state;
  const tableRows = grid.map((cells, row) =>
    schema.nodes.tableRow.create(null, cells.map((text, column) => filledCell(schema, text, existingCell(rect, rect.top + row, rect.left + column)))),
  );
  return new Slice(Fragment.from(schema.nodes.table.create(null, tableRows)), 0, 0);
}
