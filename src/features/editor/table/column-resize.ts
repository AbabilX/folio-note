import { Extension } from "@tiptap/core";
import { columnResizing } from "@tiptap/pm/tables";

export function columnResize(cellMinWidth: number) {
  return Extension.create({
    name: "tableColumnResize",

    addProseMirrorPlugins() {
      return [columnResizing({ handleWidth: 5, cellMinWidth, defaultCellMinWidth: cellMinWidth, View: null, lastColumnResizable: true })];
    },
  });
}
