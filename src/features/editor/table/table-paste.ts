import { Extension } from "@tiptap/core";
import { Fragment, Slice, type Node as ProseMirrorNode, type Schema } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { handlePaste, isInTable } from "@tiptap/pm/tables";
import type { EditorView } from "@tiptap/pm/view";
import { parseDelimitedTable } from "./delimited-text";
import { sliceForCells } from "./paste-into-cells";

interface PasteView {
  state: EditorState;
  dispatch: (tr: Transaction) => void;
}

function cellNode(schema: Schema, text: string, header: boolean): ProseMirrorNode {
  const type = header ? schema.nodes.tableHeader : schema.nodes.tableCell;
  const lines = text.split("\n").map((line) => schema.nodes.paragraph.create(null, line ? schema.text(line) : null));
  return type.create(null, lines);
}

export function tableFromRows(schema: Schema, rows: string[][], headerRow: boolean): ProseMirrorNode {
  const tableRows = rows.map((cells, index) => schema.nodes.tableRow.create(null, cells.map((text) => cellNode(schema, text, headerRow && index === 0))));
  return schema.nodes.table.create(null, tableRows);
}

export function pasteDelimitedText(view: PasteView, text: string, html: string, event?: ClipboardEvent): boolean {
  const { state } = view;
  if (html.includes("<table") || state.selection.$from.parent.type.spec.code) return false;
  const rows = parseDelimitedTable(text);
  if (!rows) return false;
  if (isInTable(state)) return handlePaste(view as EditorView, event as ClipboardEvent, sliceForCells(state, rows));
  const slice = new Slice(Fragment.from(tableFromRows(state.schema, rows, true)), 0, 0);
  view.dispatch(state.tr.replaceSelection(slice).scrollIntoView());
  return true;
}

export const TablePaste = Extension.create({
  name: "tablePaste",
  priority: 150,

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey("tablePaste"),
        props: {
          handlePaste: (view, event) => {
            const data = event.clipboardData;
            if (!data || !this.editor.isEditable) return false;
            return pasteDelimitedText(view, data.getData("text/plain"), data.getData("text/html"), event);
          },
        },
      }),
    ];
  },
});
