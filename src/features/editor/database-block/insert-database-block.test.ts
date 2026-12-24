import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { findDatabaseBlocks } from "./database-paragraphs";
import { insertDatabaseBlock } from "./insert-database-block";

const texts = (editor: ReturnType<typeof headlessEditor>) => editor.state.doc.children.map((node) => node.textContent);

describe("insertDatabaseBlock", () => {
  test("takes the place of an empty line and leaves a line to type on", () => {
    const editor = headlessEditor(paragraph("a"), paragraph());
    editor.commands.setTextSelection(4);
    insertDatabaseBlock(editor, 4, "ভ্রমণ");
    expect(texts(editor)).toEqual(["a", "ভ্রমণ", ""]);
    expect(findDatabaseBlocks(editor.state.doc)).toMatchObject([{ databaseId: 4, title: "ভ্রমণ" }]);
    expect(editor.state.selection.$from.index(0)).toBe(2);
  });

  test("goes below a line with text and in front of the next one", () => {
    const editor = headlessEditor(paragraph("a"), paragraph("b"));
    editor.commands.setTextSelection(2);
    insertDatabaseBlock(editor, 4, "");
    expect(texts(editor)).toEqual(["a", "Untitled", "b"]);
    expect(editor.state.selection.$from.index(0)).toBe(2);
  });

  test("a list keeps its items, the block comes after it", () => {
    const list = { type: "bulletList", content: [{ type: "listItem", content: [paragraph("x")] }] };
    const editor = headlessEditor(list);
    editor.commands.setTextSelection(3);
    insertDatabaseBlock(editor, 4, "T");
    expect(editor.state.doc.children.map((node) => node.type.name)).toEqual(["bulletList", "paragraph", "paragraph"]);
  });
});
