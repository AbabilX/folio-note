import { describe, expect, test } from "bun:test";
import { cellAttrs, headlessEditor, putCursorIn, sampleTable } from "./headless-editor";
import { CELL_MIN_WIDTH } from "./table-extensions";

describe("table setup", () => {
  test("columns have a sensible minimum width and resizing is our own plugin", () => {
    const editor = headlessEditor(sampleTable());
    const tableExtension = editor.extensionManager.extensions.find((extension) => extension.name === "table")!;
    expect(tableExtension.options.resizable).toBe(false);
    expect(editor.extensionManager.extensions.some((extension) => extension.name === "tableColumnResize")).toBe(true);
    expect(tableExtension.options.cellMinWidth).toBe(CELL_MIN_WIDTH);
    expect(tableExtension.options.renderWrapper).toBe(true);
    expect(CELL_MIN_WIDTH).toBeGreaterThanOrEqual(100);
  });

  test("a dragged column width is kept in the page JSON", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    editor.commands.setCellAttribute("colwidth", [240]);
    expect(cellAttrs(editor)[1][0].colwidth).toEqual([240]);
    expect(JSON.stringify(editor.getJSON())).toContain('"colwidth":[240]');
  });

  test("Tab and paste run before the built-in table handlers", () => {
    const names = headlessEditor(sampleTable()).extensionManager.extensions.map((extension) => extension.name);
    expect(names.indexOf("tableTab")).toBeLessThan(names.indexOf("table"));
    expect(names.indexOf("tablePaste")).toBeLessThan(names.indexOf("table"));
    expect(names.indexOf("tablePaste")).toBeLessThan(names.indexOf("markdownPaste"));
  });
});
