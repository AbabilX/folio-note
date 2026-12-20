import { describe, expect, test } from "bun:test";
import { Editor } from "@tiptap/core";
import type { Editor as ReactEditor } from "@tiptap/react";
import { buildExtensions } from "../../editor-extensions";
import { readEditRange, replaceWithMarkdown } from "./edit-range";
import { currentEditTarget, inlineEditKey, inlineEditPlugin, setEditTarget } from "./target-plugin";

function openEditor(markdown: string): ReactEditor {
  const content = markdown ? markdown : { type: "doc", content: [{ type: "paragraph" }] };
  const editor = new Editor({ element: null, extensions: buildExtensions(() => {}), content, contentType: markdown ? "markdown" : "json" });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  editor.registerPlugin(inlineEditPlugin());
  return editor as unknown as ReactEditor;
}

function selectText(editor: ReactEditor, text: string) {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    if (found === -1 && node.isText && node.text?.includes(text)) found = pos + node.text.indexOf(text);
  });
  editor.commands.setTextSelection({ from: found, to: found + text.length });
}

describe("readEditRange", () => {
  test("reads the selected words as markdown", () => {
    const editor = openEditor("Hello **bold** world");
    selectText(editor, "bold");
    expect(readEditRange(editor)?.markdown).toBe("**bold**");
    editor.destroy();
  });

  test("uses the whole block when nothing is selected", () => {
    const editor = openEditor("First line\n\nSecond line");
    selectText(editor, "Second");
    editor.commands.setTextSelection(editor.state.selection.from);
    const range = readEditRange(editor);
    expect(range?.markdown).toBe("Second line");
    expect(range?.before).toContain("First line");
    editor.destroy();
  });

  test("returns null for an empty block", () => {
    const editor = openEditor("");
    expect(readEditRange(editor)).toBeNull();
    editor.destroy();
  });
});

describe("replaceWithMarkdown", () => {
  test("replaces the range with parsed markdown and one undo restores it", () => {
    const editor = openEditor("Keep this.\n\nOld paragraph here.");
    selectText(editor, "Old paragraph here.");
    const range = readEditRange(editor)!;
    replaceWithMarkdown(editor, range.from, range.to, "| a | b |\n| --- | --- |\n| 1 | 2 |");
    expect(editor.getMarkdown()).toContain("| a");
    expect(editor.getMarkdown()).not.toContain("Old paragraph");
    editor.commands.undo();
    expect(editor.getMarkdown()).toContain("Old paragraph here.");
    expect(editor.getMarkdown()).toContain("Keep this.");
    editor.destroy();
  });

  test("replaces words inside a paragraph without breaking it", () => {
    const editor = openEditor("I like red apples.");
    selectText(editor, "red");
    const range = readEditRange(editor)!;
    replaceWithMarkdown(editor, range.from, range.to, "**green**");
    expect(editor.getMarkdown().trim()).toBe("I like **green** apples.");
    editor.destroy();
  });
});

describe("edit target", () => {
  test("follows the text when the page changes above it", () => {
    const editor = openEditor("Intro\n\nTarget words");
    selectText(editor, "Target");
    const from = editor.state.selection.from;
    setEditTarget(editor, { from, to: from + 6, struck: false });
    editor.commands.insertContentAt(1, { type: "text", text: "More " });
    const target = currentEditTarget(editor)!;
    expect(editor.state.doc.textBetween(target.from, target.to)).toBe("Target");
    editor.destroy();
  });

  test("setting the target is not an undo step", () => {
    const editor = openEditor("Text");
    setEditTarget(editor, { from: 1, to: 5, struck: true });
    expect(inlineEditKey.getState(editor.state)?.struck).toBe(true);
    setEditTarget(editor, null);
    expect(editor.can().undo()).toBe(false);
    editor.destroy();
  });
});

function textOf(editor: ReactEditor): string[] {
  const texts: string[] = [];
  editor.state.doc.descendants((node) => {
    if (node.isText) texts.push(node.text ?? "");
  });
  return texts;
}

function formattedEditor(content: { text: string; marks?: { type: string; attrs?: object }[] }[]): ReactEditor {
  const json = { type: "doc", content: [{ type: "paragraph", content: content.map((item) => ({ type: "text", ...item })) }] };
  const editor = new Editor({ element: null, extensions: buildExtensions(() => {}), content: json });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  editor.registerPlugin(inlineEditPlugin());
  return editor as unknown as ReactEditor;
}

const ALL_MARKS = [
  { type: "bold" },
  { type: "italic" },
  { type: "underline" },
  { type: "highlight", attrs: { color: "blue" } },
  { type: "textColor", attrs: { color: "red" } },
];

describe("formatted selections", () => {
  test("a fully formatted word keeps its marks and stays one paragraph after accept", () => {
    const editor = formattedEditor([{ text: "typed", marks: ALL_MARKS }]);
    editor.commands.setTextSelection(3);
    const range = readEditRange(editor)!;
    expect(range.plain).toBe(false);
    const before = JSON.stringify(editor.getJSON());
    replaceWithMarkdown(editor, range.from, range.to, range.markdown, range.marks);
    expect(JSON.stringify(editor.getJSON())).toBe(before);
    expect(editor.state.doc.childCount).toBe(1);
    editor.destroy();
  });

  test("marks the markdown cannot carry are sent as plain text and the reply keeps the first mark set", () => {
    const editor = formattedEditor([
      { text: "a ", marks: [{ type: "underline" }] },
      { text: "b", marks: [{ type: "underline" }, { type: "bold" }] },
      { text: " c", marks: [{ type: "bold" }] },
    ]);
    editor.commands.setTextSelection({ from: 1, to: 6 });
    const range = readEditRange(editor)!;
    expect(range.plain).toBe(true);
    expect(range.markdown).toBe("a b c");
    replaceWithMarkdown(editor, range.from, range.to, "a b c, improved", range.marks);
    expect(editor.state.doc.childCount).toBe(1);
    expect(textOf(editor).join("")).toBe("a b c, improved");
    expect(textOf(editor).join("")).not.toContain("<");
    const first = editor.getJSON().content![0].content![0];
    expect(first.marks?.map((mark) => mark.type)).toEqual(["underline"]);
    editor.destroy();
  });

  test("a whole-line edit of plain-mode text stays one paragraph", () => {
    const editor = formattedEditor([
      { text: "a ", marks: [{ type: "underline" }] },
      { text: "b", marks: [{ type: "underline" }, { type: "bold" }] },
      { text: " c", marks: [{ type: "bold" }] },
    ]);
    editor.commands.setTextSelection(3);
    const range = readEditRange(editor)!;
    replaceWithMarkdown(editor, range.from, range.to, "a b c!", range.marks);
    expect(editor.state.doc.childCount).toBe(1);
    expect(textOf(editor).join("")).toBe("a b c!");
    editor.destroy();
  });

  test("tags the parser cannot use never end up as literal text", () => {
    const editor = formattedEditor([{ text: "word" }]);
    editor.commands.setTextSelection({ from: 1, to: 5 });
    const range = readEditRange(editor)!;
    replaceWithMarkdown(editor, range.from, range.to, '<u>a <mark data-color="blue">b</u>c</mark>', range.marks);
    expect(textOf(editor).join("")).not.toContain("<");
    expect(editor.state.doc.childCount).toBe(1);
    editor.destroy();
  });
});

describe("inline atoms", () => {
  test("a selection with inline math is still sent as markdown", () => {
    const editor = openEditor("Area is $x^2$ here");
    selectText(editor, "Area");
    editor.commands.setTextSelection({ from: 1, to: editor.state.doc.content.size - 1 });
    const range = readEditRange(editor)!;
    expect(range.plain).toBe(false);
    expect(range.markdown).toContain("$x^2$");
    editor.destroy();
  });
});
