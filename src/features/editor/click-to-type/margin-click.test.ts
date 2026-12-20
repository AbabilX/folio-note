import { describe, expect, test } from "bun:test";
import { isMarginElement, marginClickKind, xInsideEditor } from "./margin-click";

const editorBox = { top: 100, bottom: 500, left: 200, right: 800 };

describe("clicks in the page margin", () => {
  test("below the last line types below", () => {
    expect(marginClickKind(600, editorBox)).toBe("below");
  });

  test("beside a line puts the caret on that line", () => {
    expect(marginClickKind(250, editorBox)).toBe("beside");
  });

  test("above the editor (title, header) does nothing", () => {
    expect(marginClickKind(50, editorBox)).toBe("none");
  });

  test("the x position is pulled inside the editor", () => {
    expect(xInsideEditor(950, editorBox)).toBe(799);
    expect(xInsideEditor(10, editorBox)).toBe(201);
    expect(xInsideEditor(400, editorBox)).toBe(400);
  });

  test("only the page's empty areas count as margin", () => {
    expect(isMarginElement(["page-column"])).toBe(true);
    expect(isMarginElement(["page-editor"])).toBe(true);
    expect(isMarginElement(["page-body"])).toBe(true);
    expect(isMarginElement(["page-title-input"])).toBe(false);
    expect(isMarginElement([])).toBe(false);
  });
});
