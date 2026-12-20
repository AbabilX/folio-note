import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { AllSelection } from "@tiptap/pm/state";
import { headlessEditor, paragraph, putCursorIn } from "../table/headless-editor";
import { selectCodeBlockContent } from "./code-select-all";

const codeBlock = (text: string, language: string | null = null): JSONContent => ({ type: "codeBlock", attrs: { language }, content: [{ type: "text", text }] });

const selectedText = (editor: ReturnType<typeof headlessEditor>) => editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to);

describe("Cmd+A inside a code block", () => {
  test("first press selects only the code", () => {
    const editor = headlessEditor(paragraph("before"), codeBlock("const a = 1;"), paragraph("after"));
    putCursorIn(editor, "const a = 1;");
    expect(selectCodeBlockContent(editor)).toBe(true);
    expect(selectedText(editor)).toBe("const a = 1;");
  });

  test("second press lets the whole page be selected", () => {
    const editor = headlessEditor(paragraph("before"), codeBlock("x"), paragraph("after"));
    putCursorIn(editor, "x");
    selectCodeBlockContent(editor);
    expect(selectCodeBlockContent(editor)).toBe(false);
    editor.commands.selectAll();
    expect(editor.state.selection).toBeInstanceOf(AllSelection);
  });

  test("works for mermaid diagram source too", () => {
    const editor = headlessEditor(codeBlock("graph TD\nA-->B", "mermaid"), paragraph("after"));
    putCursorIn(editor, "graph TD\nA-->B");
    expect(selectCodeBlockContent(editor)).toBe(true);
    expect(selectedText(editor)).toBe("graph TD\nA-->B");
  });

  test("outside a code block it does nothing", () => {
    const editor = headlessEditor(paragraph("before"), codeBlock("x"));
    putCursorIn(editor, "before");
    expect(selectCodeBlockContent(editor)).toBe(false);
  });

  test("an empty code block does nothing", () => {
    const editor = headlessEditor(paragraph("before"), { type: "codeBlock" });
    editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    expect(selectCodeBlockContent(editor)).toBe(false);
  });
});
