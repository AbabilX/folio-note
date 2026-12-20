import { describe, expect, test } from "bun:test";
import { blockTypes, headlessEditor, paragraph, putCursorIn, rowTexts, sampleTable } from "./headless-editor";
import { hasHeaderRow, TABLE_ACTIONS, type TableActionId } from "./table-actions";

function run(id: TableActionId, cursorText: string) {
  const editor = headlessEditor(paragraph("before"), sampleTable(), paragraph("after"));
  putCursorIn(editor, cursorText);
  const action = TABLE_ACTIONS.find((item) => item.id === id)!;
  action.run(editor.chain()).run();
  return editor;
}

describe("table actions", () => {
  test("add row above puts an empty row before the cursor row", () => {
    expect(rowTexts(run("rowBefore", "a"))).toEqual([["h1", "h2"], ["", ""], ["a", "b"], ["c", "d"]]);
  });

  test("add row below puts an empty row after the cursor row", () => {
    expect(rowTexts(run("rowAfter", "a"))).toEqual([["h1", "h2"], ["a", "b"], ["", ""], ["c", "d"]]);
  });

  test("add column left and right", () => {
    expect(rowTexts(run("columnBefore", "b"))[1]).toEqual(["a", "", "b"]);
    expect(rowTexts(run("columnAfter", "b"))[1]).toEqual(["a", "b", ""]);
  });

  test("delete row removes only the cursor row", () => {
    expect(rowTexts(run("deleteRow", "a"))).toEqual([["h1", "h2"], ["c", "d"]]);
  });

  test("delete column removes only the cursor column", () => {
    expect(rowTexts(run("deleteColumn", "b"))).toEqual([["h1"], ["a"], ["c"]]);
  });

  test("delete table removes the table and keeps the neighbours", () => {
    const editor = run("deleteTable", "a");
    expect(blockTypes(editor)).toEqual(["paragraph", "paragraph"]);
    expect(editor.state.doc.textContent).toBe("beforeafter");
  });

  test("header row toggles off and on", () => {
    const editor = run("headerRow", "a");
    expect(hasHeaderRow(editor.state)).toBe(false);
    TABLE_ACTIONS.find((item) => item.id === "headerRow")!.run(editor.chain()).run();
    expect(hasHeaderRow(editor.state)).toBe(true);
  });

  test("every action has a title and an icon", () => {
    for (const action of TABLE_ACTIONS) {
      expect(action.title.length).toBeGreaterThan(0);
      expect(action.icon).toBeDefined();
    }
  });

  test("hasHeaderRow is false outside a table", () => {
    expect(hasHeaderRow(headlessEditor(paragraph("x")).state)).toBe(false);
  });
});
