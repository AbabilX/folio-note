import { renderTableToMarkdown, Table, TableKit } from "@tiptap/extension-table";
import { CellBackground } from "./cell-style";
import { withColumnAlignments } from "./column-alignment";
import { columnResize } from "./column-resize";
import { TableKeys } from "./table-keys";
import { TablePaste } from "./table-paste";
import { TableTab } from "./table-tab";
import "./table.css";

export const CELL_MIN_WIDTH = 120;

const MarkdownTable = Table.extend({
  renderMarkdown: (node, helpers) => renderTableToMarkdown(withColumnAlignments(node), helpers),
});

export function tableExtensions() {
  const table = MarkdownTable.configure({ resizable: false, renderWrapper: true, cellMinWidth: CELL_MIN_WIDTH });
  return [TableKit.configure({ table: false }), table, columnResize(CELL_MIN_WIDTH), TableKeys, TableTab, CellBackground, TablePaste];
}
