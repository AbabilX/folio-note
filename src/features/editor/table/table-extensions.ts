import { TableKit } from "@tiptap/extension-table";
import { CellBackground } from "./cell-style";
import { TableKeys } from "./table-keys";
import { TablePaste } from "./table-paste";
import { TableTab } from "./table-tab";
import "./table.css";

export const CELL_MIN_WIDTH = 120;

export function tableExtensions() {
  return [TableKit.configure({ table: { resizable: true, renderWrapper: true, cellMinWidth: CELL_MIN_WIDTH, lastColumnResizable: true } }), TableKeys, TableTab, CellBackground, TablePaste];
}
