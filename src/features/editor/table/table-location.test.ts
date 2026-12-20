import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph, putCursorIn, sampleTable } from "./headless-editor";
import { shouldShowTableMenu, tablePosition } from "./table-location";

describe("table location", () => {
  test("finds the table around the cursor", () => {
    const editor = headlessEditor(paragraph("top"), sampleTable());
    putCursorIn(editor, "b");
    expect(tablePosition(editor.state)).toBe(editor.state.doc.child(0).nodeSize);
  });

  test("finds nothing outside a table", () => {
    const editor = headlessEditor(paragraph("top"), sampleTable());
    putCursorIn(editor, "top");
    expect(tablePosition(editor.state)).toBeNull();
  });

  test("the menu shows for a cursor in a cell", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(shouldShowTableMenu(editor.state, true)).toBe(true);
  });

  test("the menu stays hidden on a read-only page", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(shouldShowTableMenu(editor.state, false)).toBe(false);
  });

  test("the menu yields to the text menu while text is selected", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "h1");
    editor.commands.setTextSelection({ from: editor.state.selection.from, to: editor.state.selection.from + 2 });
    expect(shouldShowTableMenu(editor.state, true)).toBe(false);
  });

  test("the menu is hidden outside tables", () => {
    const editor = headlessEditor(paragraph("top"));
    editor.commands.setTextSelection(1);
    expect(shouldShowTableMenu(editor.state, true)).toBe(false);
  });
});
