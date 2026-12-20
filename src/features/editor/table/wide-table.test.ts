import { describe, expect, test } from "bun:test";
import { createColGroup } from "@tiptap/extension-table";
import { readFileSync } from "node:fs";
import { cell, headlessEditor, row, table } from "./headless-editor";
import { CELL_MIN_WIDTH } from "./table-extensions";

const css = readFileSync(new URL("./table.css", import.meta.url), "utf8");

function ruleBody(selector: string): string {
  const start = css.indexOf(`${selector} {`);
  return start < 0 ? "" : css.slice(start, css.indexOf("}", start));
}

function wideTable(columns: number) {
  const texts = Array.from({ length: columns }, (_, index) => `c${index}`);
  return table(row(...texts.map((text) => cell(text, "tableHeader"))), row(...texts.map((text) => cell(text))));
}

describe("a very wide table", () => {
  test("gets one column entry per column and a minimum width for all of them", () => {
    const editor = headlessEditor(wideTable(14));
    const { colgroup, tableMinWidth } = createColGroup(editor.state.doc.firstChild!, CELL_MIN_WIDTH);
    expect(colgroup!.length - 2).toBe(14);
    expect(tableMinWidth).toBe(`${14 * CELL_MIN_WIDTH}px`);
  });

  test("cells are not positioned, so WebKit still paints their borders and text", () => {
    const cellRule = ruleBody(".page-body .ProseMirror th,\n.page-body .ProseMirror td");
    expect(cellRule).toContain("border:");
    expect(cellRule).not.toContain("position: relative");
  });

  test("the scrolling wrapper does not round-clip the table", () => {
    expect(ruleBody(".page-body .ProseMirror .tableWrapper")).not.toContain("border-radius");
  });

  test("the resize handle still has a positioned cell to sit in", () => {
    expect(css).toContain(":has(.column-resize-handle)");
  });
});
