import { describe, expect, test } from "bun:test";
import { blockTypes, headlessEditor, paragraph, sampleTable } from "../table/headless-editor";
import { deleteBlock, duplicateBlock } from "./block-actions";

describe("block actions on a table", () => {
  test("duplicate copies the whole table right after it", () => {
    const editor = headlessEditor(paragraph("top"), sampleTable(), paragraph("end"));
    duplicateBlock(editor.chain(), editor.state.doc, 5);
    expect(blockTypes(editor)).toEqual(["paragraph", "table", "table", "paragraph"]);
    expect(editor.state.doc.child(2).toJSON()).toEqual(editor.state.doc.child(1).toJSON());
  });

  test("delete removes the whole table and nothing else", () => {
    const editor = headlessEditor(paragraph("top"), sampleTable(), paragraph("end"));
    deleteBlock(editor.chain(), editor.state.doc, 5);
    expect(blockTypes(editor)).toEqual(["paragraph", "paragraph"]);
    expect(editor.state.doc.textContent).toBe("topend");
  });

  test("deleting the only block leaves a valid empty page", () => {
    const editor = headlessEditor(sampleTable());
    deleteBlock(editor.chain(), editor.state.doc, 0);
    expect(blockTypes(editor)).toEqual(["paragraph"]);
    editor.state.doc.check();
  });

  test("a stale position changes nothing", () => {
    const editor = headlessEditor(paragraph("only"));
    deleteBlock(editor.chain(), editor.state.doc, 99);
    duplicateBlock(editor.chain(), editor.state.doc, 99);
    expect(blockTypes(editor)).toEqual(["paragraph"]);
  });
});
