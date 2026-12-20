import { describe, expect, test } from "bun:test";
import type { Editor } from "@tiptap/core";
import { headlessEditor, paragraph, putCursorIn, rowTexts, sampleTable } from "./headless-editor";
import { TableTab } from "./table-tab";

function press(editor: Editor, key: "Tab" | "Shift-Tab") {
  const shortcuts = TableTab.config.addKeyboardShortcuts!.call({} as never) as Record<string, (props: { editor: Editor }) => boolean>;
  return shortcuts[key]({ editor });
}

function caret(editor: Editor) {
  const { selection } = editor.state;
  return { empty: selection.empty, text: selection.$from.parent.textContent, offset: selection.$from.parentOffset };
}

describe("Tab between table cells", () => {
  test("Tab puts the caret at the end of the next cell and selects nothing", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(press(editor, "Tab")).toBe(true);
    expect(caret(editor)).toEqual({ empty: true, text: "b", offset: 1 });
  });

  test("Tab wraps to the first cell of the next row", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "b");
    press(editor, "Tab");
    expect(caret(editor)).toEqual({ empty: true, text: "c", offset: 1 });
  });

  test("Shift+Tab puts the caret at the end of the previous cell", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "d");
    expect(press(editor, "Shift-Tab")).toBe(true);
    expect(caret(editor)).toEqual({ empty: true, text: "c", offset: 1 });
  });

  test("typing after Tab keeps the text that was in the cell", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    press(editor, "Shift-Tab");
    editor.commands.insertContent({ type: "text", text: "X" });
    expect(rowTexts(editor)[0]).toEqual(["h1", "h2X"]);
  });

  test("Tab in the last cell adds a row and lands in it", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "d");
    expect(press(editor, "Tab")).toBe(true);
    expect(rowTexts(editor)).toHaveLength(4);
    expect(editor.state.selection.$from.index(-3)).toBe(3);
    expect(editor.state.selection.empty).toBe(true);
  });

  test("Shift+Tab in the first cell stays in the table", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "h1");
    expect(press(editor, "Shift-Tab")).toBe(true);
    expect(caret(editor).text).toBe("h1");
  });

  test("outside a table Tab is left to other keys", () => {
    const editor = headlessEditor(paragraph("x"));
    editor.commands.setTextSelection(1);
    expect(press(editor, "Tab")).toBe(false);
  });

  test("inside a list in a cell Tab is left to the list", () => {
    const list = { type: "bulletList", content: [{ type: "listItem", content: [paragraph("item")] }] };
    const editor = headlessEditor({ type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [list] }, { type: "tableCell", content: [paragraph("z")] }] }] });
    putCursorIn(editor, "item");
    expect(press(editor, "Tab")).toBe(false);
  });
});
