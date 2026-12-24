import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  ColumnDeleteIcon,
  Delete02Icon,
  InsertColumnLeftIcon,
  InsertColumnRightIcon,
  InsertRowDownIcon,
  InsertRowUpIcon,
  RowDeleteIcon,
  LayoutTable01Icon,
  LayoutTable02Icon,
  TableCellsMergeIcon,
  TableCellsSplitIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { EditorState } from "@tiptap/pm/state";
import type { ChainedCommands, Editor } from "@tiptap/react";
import { tablePosition } from "./table-location";
import { canMoveRow, moveRow } from "./table-rows";

export type TableActionId =
  | "rowBefore"
  | "rowAfter"
  | "columnBefore"
  | "columnAfter"
  | "moveRowUp"
  | "moveRowDown"
  | "mergeCells"
  | "splitCell"
  | "deleteRow"
  | "deleteColumn"
  | "headerRow"
  | "headerColumn"
  | "deleteTable";

export interface TableAction {
  id: TableActionId;
  title: string;
  icon: IconSvgElement;
  group: number;
  run: (chain: ChainedCommands) => ChainedCommands;
  onlyWhenPossible?: boolean;
  shortcut?: string;
}

export const TABLE_ACTIONS: TableAction[] = [
  { id: "rowBefore", title: "Add row above", icon: InsertRowUpIcon, group: 0, run: (chain) => chain.addRowBefore() },
  { id: "rowAfter", title: "Add row below", icon: InsertRowDownIcon, group: 0, run: (chain) => chain.addRowAfter() },
  { id: "columnBefore", title: "Add column left", icon: InsertColumnLeftIcon, group: 0, run: (chain) => chain.addColumnBefore() },
  { id: "columnAfter", title: "Add column right", icon: InsertColumnRightIcon, group: 0, run: (chain) => chain.addColumnAfter() },
  { id: "moveRowUp", title: "Move row up", icon: ArrowUp02Icon, group: 1, run: (chain) => moveRow(chain, -1) },
  { id: "moveRowDown", title: "Move row down", icon: ArrowDown02Icon, group: 1, run: (chain) => moveRow(chain, 1) },
  { id: "mergeCells", title: "Merge cells", icon: TableCellsMergeIcon, group: 2, run: (chain) => chain.mergeCells(), onlyWhenPossible: true },
  { id: "splitCell", title: "Split cell", icon: TableCellsSplitIcon, group: 2, run: (chain) => chain.splitCell(), onlyWhenPossible: true },
  { id: "deleteRow", title: "Delete row", icon: RowDeleteIcon, group: 3, run: (chain) => chain.deleteRow() },
  { id: "deleteColumn", title: "Delete column", icon: ColumnDeleteIcon, group: 3, run: (chain) => chain.deleteColumn() },
  { id: "headerRow", title: "Header row", icon: LayoutTable01Icon, group: 4, run: (chain) => chain.toggleHeaderRow() },
  { id: "headerColumn", title: "Header column", icon: LayoutTable02Icon, group: 4, run: (chain) => chain.toggleHeaderColumn() },
  { id: "deleteTable", title: "Delete table", icon: Delete02Icon, group: 5, run: (chain) => chain.deleteTable(), shortcut: "select all cells, then ⌫" },
];

export function actionTooltip(action: TableAction): string {
  return action.shortcut ? `${action.title} (${action.shortcut})` : action.title;
}

export function isActionAvailable(action: TableAction, editor: Editor): boolean {
  if (action.id === "moveRowUp") return canMoveRow(editor.state, -1);
  if (action.id === "moveRowDown") return canMoveRow(editor.state, 1);
  if (!action.onlyWhenPossible) return true;
  return action.run(editor.can().chain()).run();
}

function tableNode(state: EditorState) {
  const pos = tablePosition(state);
  return pos === null ? null : state.doc.nodeAt(pos);
}

export function hasHeaderRow(state: EditorState): boolean {
  const firstRow = tableNode(state)?.firstChild;
  return !!firstRow && firstRow.children.every((cell) => cell.type.name === "tableHeader");
}

export function hasHeaderColumn(state: EditorState): boolean {
  const table = tableNode(state);
  return !!table && table.children.every((row) => row.firstChild?.type.name === "tableHeader");
}
