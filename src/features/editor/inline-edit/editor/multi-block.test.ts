import { describe, expect, test } from "bun:test";
import { Editor } from "@tiptap/core";
import type { Editor as ReactEditor, JSONContent } from "@tiptap/react";
import { buildExtensions } from "../../editor-extensions";
import { readEditRange, replaceWithMarkdown } from "./edit-range";

function openEditor(content: string | JSONContent): ReactEditor {
  const contentType = typeof content === "string" ? "markdown" : "json";
  const editor = new Editor({ element: null, extensions: buildExtensions(() => {}), content, contentType });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor as unknown as ReactEditor;
}

function positionOf(editor: ReactEditor, text: string): number {
  let found = -1;
  editor.state.doc.descendants((node, pos) => {
    if (found === -1 && node.isText && node.text?.includes(text)) found = pos + node.text.indexOf(text);
  });
  return found;
}

function selectBetween(editor: ReactEditor, start: string, end: string) {
  editor.commands.setTextSelection({ from: positionOf(editor, start), to: positionOf(editor, end) + end.length });
}

function topTypes(editor: ReactEditor): string[] {
  return (editor.getJSON().content ?? []).map((node) => node.type ?? "");
}

describe("multi-block selections", () => {
  test("heading and paragraph keep their structure after accept", () => {
    const editor = openEditor("Before text\n\n# Title here\n\nSome body text\n\nAfter text");
    selectBetween(editor, "here", "body");
    const range = readEditRange(editor)!;
    expect(range.plain).toBe(false);
    expect(range.markdown).toBe("# Title here\n\nSome body text");
    replaceWithMarkdown(editor, range.from, range.to, "# New title\n\nShort body", range.marks);
    expect(topTypes(editor)).toEqual(["paragraph", "heading", "paragraph", "paragraph"]);
    expect(editor.getMarkdown()).toContain("# New title");
    expect(editor.getMarkdown()).toContain("Before text");
    editor.destroy();
  });

  test("a selection through a table sends the whole table and puts a table back", () => {
    const editor = openEditor("Intro line\n\n| Name | Age |\n| --- | --- |\n| Alice | 30 |\n\nAfter line");
    selectBetween(editor, "line", "Alice");
    const range = readEditRange(editor)!;
    expect(range.plain).toBe(false);
    expect(range.markdown).toContain("| Name");
    expect(range.markdown).toContain("Intro line");
    replaceWithMarkdown(editor, range.from, range.to, "Intro\n\n| Name | Age |\n| --- | --- |\n| Bob | 40 |", range.marks);
    expect(topTypes(editor)).toEqual(["paragraph", "table", "paragraph"]);
    expect(editor.getMarkdown()).toContain("Bob");
    editor.destroy();
  });

  test("a selection across list items keeps the list", () => {
    const editor = openEditor("- one\n- two\n- three");
    selectBetween(editor, "one", "tw");
    const range = readEditRange(editor)!;
    expect(range.markdown).toBe("- one\n- two\n- three");
    replaceWithMarkdown(editor, range.from, range.to, "- uno\n- dos\n- tres", range.marks);
    expect(topTypes(editor)).toEqual(["bulletList"]);
    expect(editor.getJSON().content![0].content).toHaveLength(3);
    editor.destroy();
  });

  test("marks markdown cannot carry never make a multi-block selection plain text", () => {
    const editor = openEditor({
      type: "doc",
      content: [
        { type: "paragraph", content: [
          { type: "text", text: "a ", marks: [{ type: "underline" }] },
          { type: "text", text: "b", marks: [{ type: "underline" }, { type: "bold" }] },
        ] },
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Head" }] },
      ],
    });
    editor.commands.setTextSelection({ from: 2, to: editor.state.doc.content.size - 2 });
    const range = readEditRange(editor)!;
    expect(range.plain).toBe(false);
    expect(range.markdown).toContain("## Head");
    editor.destroy();
  });

  test("one undo restores the original blocks", () => {
    const editor = openEditor("# Title here\n\nSome body text");
    selectBetween(editor, "here", "body");
    const range = readEditRange(editor)!;
    const before = JSON.stringify(editor.getJSON());
    replaceWithMarkdown(editor, range.from, range.to, "Flat", range.marks);
    editor.commands.undo();
    expect(JSON.stringify(editor.getJSON())).toBe(before);
    editor.destroy();
  });
});
