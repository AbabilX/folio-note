import { describe, expect, test } from "bun:test";
import { Selection, TextSelection } from "@tiptap/pm/state";
import { headlessEditor, paragraph, putCursorIn, sampleTable } from "./headless-editor";
import { cellBelowSelection, isPlainCellLine } from "./cell-below";

function textAt(selection: Selection | null) {
  return selection?.$from.parent.textContent;
}

describe("cellBelowSelection", () => {
  test("goes to the cell under the cursor", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "h2");
    expect(textAt(cellBelowSelection(editor.state))).toBe("b");
    putCursorIn(editor, "a");
    expect(textAt(cellBelowSelection(editor.state))).toBe("c");
  });

  test("is null in the last row so the caller can add a row", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "d");
    expect(cellBelowSelection(editor.state)).toBeNull();
  });

  test("is null outside a table", () => {
    const editor = headlessEditor(paragraph("x"));
    editor.commands.setTextSelection(1);
    expect(cellBelowSelection(editor.state)).toBeNull();
  });

  test("lands inside the cell as a text cursor", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "h1");
    expect(cellBelowSelection(editor.state)).toBeInstanceOf(TextSelection);
  });
});

describe("isPlainCellLine", () => {
  test("is true for a line directly inside a cell", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(isPlainCellLine(editor.state)).toBe(true);
  });

  test("is false in a normal paragraph", () => {
    const editor = headlessEditor(paragraph("x"));
    editor.commands.setTextSelection(1);
    expect(isPlainCellLine(editor.state)).toBe(false);
  });

  test("is false in a list inside a cell so lists keep their own Enter", () => {
    const list = { type: "bulletList", content: [{ type: "listItem", content: [paragraph("item")] }] };
    const withList = { type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [list] }] }] };
    const editor = headlessEditor(withList);
    putCursorIn(editor, "item");
    expect(isPlainCellLine(editor.state)).toBe(false);
  });
});
