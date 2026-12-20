import { describe, expect, test } from "bun:test";
import { cellAttrs, headlessEditor, putCursorIn, rowTexts, sampleTable, selectCells } from "./headless-editor";
import { hasHeaderColumn, hasHeaderRow, isActionAvailable, TABLE_ACTIONS, type TableActionId } from "./table-actions";

function action(id: TableActionId) {
  return TABLE_ACTIONS.find((item) => item.id === id)!;
}

describe("header column", () => {
  test("toggles on and off", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(hasHeaderColumn(editor.state)).toBe(false);
    action("headerColumn").run(editor.chain()).run();
    expect(hasHeaderColumn(editor.state)).toBe(true);
    expect(editor.state.doc.firstChild!.child(2).firstChild!.type.name).toBe("tableHeader");
    action("headerColumn").run(editor.chain()).run();
    expect(hasHeaderColumn(editor.state)).toBe(false);
  });

  test("a header column alone does not count as a header row", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    action("headerRow").run(editor.chain()).run();
    action("headerColumn").run(editor.chain()).run();
    expect(hasHeaderRow(editor.state)).toBe(false);
    expect(hasHeaderColumn(editor.state)).toBe(true);
  });
});

describe("merge and split", () => {
  test("merge shows only for a multi-cell selection and joins the cells", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(isActionAvailable(action("mergeCells"), editor)).toBe(false);
    selectCells(editor, "a", "b");
    expect(isActionAvailable(action("mergeCells"), editor)).toBe(true);
    action("mergeCells").run(editor.chain()).run();
    expect(cellAttrs(editor)[1]).toHaveLength(1);
    expect(cellAttrs(editor)[1][0].colspan).toBe(2);
  });

  test("split shows only on a merged cell and restores the grid", () => {
    const editor = headlessEditor(sampleTable());
    selectCells(editor, "a", "c");
    action("mergeCells").run(editor.chain()).run();
    putCursorIn(editor, "b");
    expect(isActionAvailable(action("splitCell"), editor)).toBe(false);
    putCursorIn(editor, "a");
    expect(isActionAvailable(action("splitCell"), editor)).toBe(true);
    action("splitCell").run(editor.chain()).run();
    expect(rowTexts(editor).map((cells) => cells.length)).toEqual([2, 2, 2]);
  });

  test("row and column actions stay available", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    expect(isActionAvailable(action("rowAfter"), editor)).toBe(true);
    expect(isActionAvailable(action("moveRowDown"), editor)).toBe(true);
    expect(isActionAvailable(action("moveRowUp"), editor)).toBe(false);
  });
});
