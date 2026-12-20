import {
  ColumnDeleteIcon,
  Delete02Icon,
  InsertColumnLeftIcon,
  InsertColumnRightIcon,
  InsertRowDownIcon,
  InsertRowUpIcon,
  RowDeleteIcon,
  Table01Icon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { EditorState } from "@tiptap/pm/state";
import type { ChainedCommands } from "@tiptap/react";
import { tablePosition } from "./table-location";

export type TableActionId = "rowBefore" | "rowAfter" | "columnBefore" | "columnAfter" | "deleteRow" | "deleteColumn" | "headerRow" | "deleteTable";

export interface TableAction {
  id: TableActionId;
  title: string;
  icon: IconSvgElement;
  group: number;
  run: (chain: ChainedCommands) => ChainedCommands;
}

export const TABLE_ACTIONS: TableAction[] = [
  { id: "rowBefore", title: "Add row above", icon: InsertRowUpIcon, group: 0, run: (chain) => chain.addRowBefore() },
  { id: "rowAfter", title: "Add row below", icon: InsertRowDownIcon, group: 0, run: (chain) => chain.addRowAfter() },
  { id: "columnBefore", title: "Add column left", icon: InsertColumnLeftIcon, group: 0, run: (chain) => chain.addColumnBefore() },
  { id: "columnAfter", title: "Add column right", icon: InsertColumnRightIcon, group: 0, run: (chain) => chain.addColumnAfter() },
  { id: "deleteRow", title: "Delete row", icon: RowDeleteIcon, group: 1, run: (chain) => chain.deleteRow() },
  { id: "deleteColumn", title: "Delete column", icon: ColumnDeleteIcon, group: 1, run: (chain) => chain.deleteColumn() },
  { id: "headerRow", title: "Header row", icon: Table01Icon, group: 2, run: (chain) => chain.toggleHeaderRow() },
  { id: "deleteTable", title: "Delete table", icon: Delete02Icon, group: 3, run: (chain) => chain.deleteTable() },
];

export function hasHeaderRow(state: EditorState): boolean {
  const pos = tablePosition(state);
  if (pos === null) return false;
  return state.doc.nodeAt(pos)?.firstChild?.firstChild?.type.name === "tableHeader";
}
