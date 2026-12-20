import { describe, expect, test } from "bun:test";
import type { Editor } from "@tiptap/core";
import { headlessEditor, paragraph, cell, row, table } from "../table/headless-editor";

function typeText(editor: Editor, text: string) {
  for (const character of text) {
    const { from, to } = editor.state.selection;
    const insert = () => editor.state.tr.insertText(character, from, to);
    const handled = editor.extensionManager.plugins.some((plugin) => plugin.props.handleTextInput?.call(plugin, editor.view, from, to, character, insert));
    if (!handled) editor.view.dispatch(editor.state.tr.insertText(character, from, to));
  }
}

function inlineParts(editor: Editor): string[] {
  const parts: string[] = [];
  editor.state.doc.descendants((node) => {
    if (node.isText) parts.push(node.text ?? "");
    if (node.type.name === "mathInline") parts.push(`[${node.attrs.latex}]`);
  });
  return parts;
}

describe("typing inline math", () => {
  test("$x^2$ in a paragraph leaves no stray dollar sign", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    typeText(editor, "Math test $x^2$");
    expect(inlineParts(editor)).toEqual(["Math test ", "[x^2]"]);
  });

  test("$x^2$ at the start of a line becomes only the formula", () => {
    const editor = headlessEditor(paragraph());
    editor.commands.setTextSelection(1);
    typeText(editor, "$x^2$");
    expect(inlineParts(editor)).toEqual(["[x^2]"]);
  });

  test("$x^2$ inside a table cell leaves no stray dollar sign", () => {
    const editor = headlessEditor(table(row(cell(""), cell("b"))));
    editor.commands.setTextSelection(3);
    typeText(editor, "$x^2$");
    expect(inlineParts(editor)).toEqual(["[x^2]", "b"]);
  });
});
