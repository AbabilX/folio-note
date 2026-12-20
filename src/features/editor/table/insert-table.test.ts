import { describe, expect, test } from "bun:test";
import { blockTypes, headlessEditor, paragraph, rowTexts } from "./headless-editor";
import { insertDefaultTable } from "./insert-table";

describe("insertDefaultTable", () => {
  test("replaces an empty line with a 3 by 3 table with a header row", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    insertDefaultTable(editor.chain()).run();
    expect(rowTexts(editor)).toHaveLength(3);
    expect(rowTexts(editor)[0]).toHaveLength(3);
    expect(editor.state.doc.firstChild?.firstChild?.firstChild?.type.name).toBe("tableHeader");
    expect(editor.state.doc.firstChild?.child(1).firstChild?.type.name).toBe("tableCell");
  });

  test("leaves a line to type on after a table that ends the page", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    insertDefaultTable(editor.chain()).run();
    expect(blockTypes(editor)).toEqual(["table", "paragraph"]);
  });

  test("puts the cursor in the first header cell", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    insertDefaultTable(editor.chain()).run();
    const { $from } = editor.state.selection;
    expect($from.node(-1).type.name).toBe("tableHeader");
    expect($from.node(-1)).toBe(editor.state.doc.firstChild!.firstChild!.firstChild!);
  });

  test("keeps the text that follows and adds no extra line", () => {
    const editor = headlessEditor(paragraph(), paragraph("after"));
    editor.commands.setTextSelection(1);
    insertDefaultTable(editor.chain()).run();
    expect(blockTypes(editor)).toEqual(["table", "paragraph"]);
    expect(editor.state.doc.lastChild?.textContent).toBe("after");
  });

  test("splits a line of text instead of eating it", () => {
    const editor = headlessEditor(paragraph("abcd"));
    editor.commands.setTextSelection(3);
    insertDefaultTable(editor.chain()).run();
    expect(editor.state.doc.textContent).toBe("abcd");
    expect(blockTypes(editor)).toContain("table");
  });
});
