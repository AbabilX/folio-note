import { describe, expect, test } from "bun:test";
import { cellAttrs, headlessEditor, putCursorIn, sampleTable, selectCells } from "./headless-editor";
import { selectedCellValue, setCellAlign, setCellBackground } from "./cell-style";

describe("cell background colour", () => {
  test("colours only the cell with the cursor", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    setCellBackground(editor.chain(), "blue").run();
    expect(cellAttrs(editor)[1].map((attrs) => attrs.background)).toEqual(["blue", null]);
  });

  test("colours every selected cell and clears them again", () => {
    const editor = headlessEditor(sampleTable());
    selectCells(editor, "a", "d");
    setCellBackground(editor.chain(), "red").run();
    expect(cellAttrs(editor).map((row) => row.map((attrs) => attrs.background))).toEqual([[null, null], ["red", "red"], ["red", "red"]]);
    setCellBackground(editor.chain(), null).run();
    expect(cellAttrs(editor)[2].map((attrs) => attrs.background)).toEqual([null, null]);
  });

  test("is saved in the page JSON", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "h1");
    setCellBackground(editor.chain(), "green").run();
    expect(JSON.stringify(editor.getJSON())).toContain('"background":"green"');
  });

  test("draws only known colour names", () => {
    const editor = headlessEditor(sampleTable());
    const type = editor.schema.nodes.tableCell;
    const draw = (background: string) => JSON.stringify(type.spec.toDOM!(type.create({ background }, editor.schema.nodes.paragraph.create())));
    expect(draw("purple")).toContain('"data-background":"purple"');
    expect(draw('red" onclick="x')).not.toContain("data-background");
  });

  test("reports the colour of the selected cell", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "b");
    setCellBackground(editor.chain(), "yellow").run();
    expect(selectedCellValue(editor.state, "background")).toBe("yellow");
    putCursorIn(editor, "a");
    expect(selectedCellValue(editor.state, "background")).toBeNull();
  });
});

describe("cell text alignment", () => {
  test("aligns selected cells and resets them", () => {
    const editor = headlessEditor(sampleTable());
    selectCells(editor, "h2", "d");
    setCellAlign(editor.chain(), "right").run();
    expect(cellAttrs(editor).map((row) => row.map((attrs) => attrs.align))).toEqual([[null, "right"], [null, "right"], [null, "right"]]);
    expect(selectedCellValue(editor.state, "align")).toBe("right");
    setCellAlign(editor.chain(), null).run();
    expect(cellAttrs(editor)[0][1].align).toBeNull();
  });
});
