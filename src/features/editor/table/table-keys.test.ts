import { describe, expect, test } from "bun:test";
import type { Editor } from "@tiptap/core";
import { headlessEditor, paragraph, putCursorIn, rowTexts, sampleTable } from "./headless-editor";
import { TableKeys } from "./table-keys";

function pressEnter(editor: Editor) {
  const shortcuts = TableKeys.config.addKeyboardShortcuts!.call({} as never) as Record<string, (props: { editor: Editor }) => boolean>;
  return shortcuts.Enter({ editor });
}

describe("Enter inside a table cell", () => {
  test("moves down to the same column of the next row", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(pressEnter(editor)).toBe(true);
    expect(editor.state.selection.$from.parent.textContent).toBe("c");
    expect(rowTexts(editor)).toHaveLength(3);
  });

  test("in the last row adds a row and lands in it", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "d");
    expect(pressEnter(editor)).toBe(true);
    expect(rowTexts(editor)).toEqual([["h1", "h2"], ["a", "b"], ["c", "d"], ["", ""]]);
    const { $from } = editor.state.selection;
    expect($from.node(-3).childCount).toBe(4);
    expect($from.index(-3)).toBe(3);
    expect($from.index(-2)).toBe(1);
  });

  test("never splits a cell into two paragraphs", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    pressEnter(editor);
    editor.state.doc.descendants((node) => {
      if (node.type.name === "tableCell" || node.type.name === "tableHeader") expect(node.childCount).toBe(1);
    });
  });

  test("outside a table it does nothing so normal Enter runs", () => {
    const editor = headlessEditor(paragraph("x"));
    editor.commands.setTextSelection(1);
    expect(pressEnter(editor)).toBe(false);
  });
});
