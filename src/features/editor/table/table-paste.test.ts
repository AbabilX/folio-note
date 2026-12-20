import { describe, expect, test } from "bun:test";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState, Transaction } from "@tiptap/pm/state";
import { headlessEditor, paragraph, putCursorIn, sampleTable, selectCells } from "./headless-editor";
import { pasteDelimitedText } from "./table-paste";

function fakeView(start: EditorState) {
  let state = start;
  return {
    get state() {
      return state;
    },
    dispatch(tr: Transaction) {
      state = state.apply(tr);
    },
  };
}

function tables(doc: ProseMirrorNode) {
  const found: string[][][] = [];
  doc.forEach((node) => {
    if (node.type.name !== "table") return;
    const rows: string[][] = [];
    node.forEach((tableRow) => rows.push(tableRow.children.map((tableCell) => tableCell.textContent)));
    found.push(rows);
  });
  return found;
}

describe("pasting spreadsheet text", () => {
  test("outside a table it becomes a table with a header row", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    const view = fakeView(editor.state);
    expect(pasteDelimitedText(view, "Fruit\tPrice\nApple\t3", "")).toBe(true);
    expect(tables(view.state.doc)).toEqual([[["Fruit", "Price"], ["Apple", "3"]]]);
    expect(view.state.doc.firstChild!.firstChild!.firstChild!.type.name).toBe("tableHeader");
  });

  test("a cell with two lines keeps both lines", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    const view = fakeView(editor.state);
    pasteDelimitedText(view, 'a\t"one\ntwo"\nb\tc', "");
    expect(view.state.doc.firstChild!.child(0).child(1).childCount).toBe(2);
  });

  test("inside a table it fills the cells from the cursor", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    const view = fakeView(editor.state);
    expect(pasteDelimitedText(view, "1\t2\n3\t4", "")).toBe(true);
    expect(tables(view.state.doc)).toEqual([[["h1", "h2"], ["1", "2"], ["3", "4"]]]);
  });

  test("inside a table it grows the table when the paste is bigger", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "c");
    const view = fakeView(editor.state);
    pasteDelimitedText(view, "1\t2\t3\n4\t5\t6", "");
    expect(tables(view.state.doc)[0]).toHaveLength(4);
    expect(tables(view.state.doc)[0][2]).toEqual(["1", "2", "3"]);
  });

  test("leaves HTML tables and normal text to the usual paste", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    const view = fakeView(editor.state);
    expect(pasteDelimitedText(view, "a\tb\nc\td", "<table><tr><td>a</td></tr></table>")).toBe(false);
    expect(pasteDelimitedText(view, "hello\nworld", "")).toBe(false);
  });

  test("a code block keeps the raw text", () => {
    const editor = headlessEditor({ type: "codeBlock", content: [{ type: "text", text: "x" }] });
    editor.commands.setTextSelection(1);
    expect(pasteDelimitedText(fakeView(editor.state), "a\tb\nc\td", "")).toBe(false);
  });

  test("into selected cells it fills only that range", () => {
    const editor = headlessEditor(sampleTable());
    selectCells(editor, "a", "c");
    const view = fakeView(editor.state);
    expect(pasteDelimitedText(view, "1\t2\n3\t4\n5\t6", "")).toBe(true);
    expect(tables(view.state.doc)).toEqual([[["h1", "h2"], ["1", "b"], ["3", "d"]]]);
  });

  test("pasting over styled cells keeps their colour, alignment and width", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "a");
    editor.chain().setCellAttribute("background", "purple").setCellAttribute("align", "right").setCellAttribute("colwidth", [200]).run();
    putCursorIn(editor, "d");
    editor.commands.setCellAttribute("background", "yellow");
    putCursorIn(editor, "a");
    const view = fakeView(editor.state);
    pasteDelimitedText(view, "1\t2\n3\t4", "");
    const body = view.state.doc.firstChild!;
    expect(tables(view.state.doc)).toEqual([[["h1", "h2"], ["1", "2"], ["3", "4"]]]);
    expect(body.child(1).child(0).attrs).toMatchObject({ background: "purple", align: "right", colwidth: [200] });
    expect(body.child(2).child(1).attrs.background).toBe("yellow");
  });

  test("pasting into the header row keeps those cells headers", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "h1");
    const view = fakeView(editor.state);
    pasteDelimitedText(view, "x\ty\n1\t2", "");
    expect(tables(view.state.doc)[0][0]).toEqual(["x", "y"]);
    expect(view.state.doc.firstChild!.child(0).child(1).type.name).toBe("tableHeader");
  });

  test("pasting into selected styled cells keeps their colours", () => {
    const editor = headlessEditor(sampleTable());
    putCursorIn(editor, "c");
    editor.commands.setCellAttribute("background", "red");
    selectCells(editor, "a", "c");
    const view = fakeView(editor.state);
    pasteDelimitedText(view, "1\t9\n2\t8", "");
    expect(view.state.doc.firstChild!.child(2).child(0).attrs.background).toBe("red");
    expect(tables(view.state.doc)[0][2]).toEqual(["2", "d"]);
  });
});
