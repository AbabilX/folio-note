import { Extension } from "@tiptap/core";
import { cellBelowSelection, isPlainCellLine } from "./cell-below";

export const TableKeys = Extension.create({
  name: "tableKeys",

  addKeyboardShortcuts() {
    return {
      Enter: ({ editor }) => {
        if (!editor.isEditable || !isPlainCellLine(editor.state)) return false;
        if (!cellBelowSelection(editor.state) && !editor.commands.addRowAfter()) return false;
        const below = cellBelowSelection(editor.state);
        if (!below) return false;
        return editor.commands.command(({ tr }) => {
          tr.setSelection(below).scrollIntoView();
          return true;
        });
      },
    };
  },
});
