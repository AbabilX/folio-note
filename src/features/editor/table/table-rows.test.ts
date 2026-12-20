import { describe, expect, test } from "bun:test";
import { cell, headlessEditor, putCursorIn, row, rowTexts, sampleTable, table } from "./headless-editor";
import { canMoveRow, moveRow } from "./table-rows";

const plainTable = () => table(row(cell("a"), cell("b")), row(cell("c"), cell("d")), row(cell("e"), cell("f")));

describe("move row", () => {
  test("moves the cursor row down and keeps the cursor in it", () => {
    const editor = headlessEditor(plainTable());
    putCursorIn(editor, "b");
    expect(moveRow(editor.chain(), 1).run()).toBe(true);
    expect(rowTexts(editor)).toEqual([["c", "d"], ["a", "b"], ["e", "f"]]);
    expect(editor.state.selection.empty).toBe(true);
    expect(editor.state.selection.$from.parent.textContent).toBe("b");
  });

  test("moves the cursor row up", () => {
    const editor = headlessEditor(plainTable());
    putCursorIn(editor, "e");
    moveRow(editor.chain(), -1).run();
    expect(rowTexts(editor)).toEqual([["a", "b"], ["e", "f"], ["c", "d"]]);
  });

  test("cannot move past the edges", () => {
    const editor = headlessEditor(plainTable());
    putCursorIn(editor, "a");
    expect(canMoveRow(editor.state, -1)).toBe(false);
    putCursorIn(editor, "f");
    expect(canMoveRow(editor.state, 1)).toBe(false);
    expect(moveRow(editor.chain(), 1).run()).toBe(false);
    expect(rowTexts(editor)).toEqual([["a", "b"], ["c", "d"], ["e", "f"]]);
  });

  test("the header row stays on top", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "h1");
    expect(canMoveRow(editor.state, 1)).toBe(false);
    putCursorIn(editor, "a");
    expect(canMoveRow(editor.state, -1)).toBe(false);
    expect(canMoveRow(editor.state, 1)).toBe(true);
  });

  test("is refused outside a table", () => {
    const editor = headlessEditor({ type: "paragraph" });
    expect(canMoveRow(editor.state, 1)).toBe(false);
  });
});
