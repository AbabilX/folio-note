import { describe, expect, test } from "bun:test";
import { Editor } from "@tiptap/core";
import { columnResizingPluginKey } from "@tiptap/pm/tables";
import { buildExtensions } from "../editor-extensions";
import { cellAttrs, putCursorIn, sampleTable } from "./headless-editor";

function hasResizing(editor: Editor) {
  return editor.extensionManager.plugins.some((plugin) => plugin.spec.key === columnResizingPluginKey);
}

function readOnlyEditor() {
  return new Editor({ element: null as unknown as HTMLElement, editable: false, extensions: buildExtensions(() => {}), content: { type: "doc", content: [sampleTable()] } });
}

describe("column resizing", () => {
  test("is installed even when the editor starts read-only", () => {
    const editor = readOnlyEditor();
    expect(hasResizing(editor)).toBe(true);
  });

  test("is still there after the page becomes editable", () => {
    const editor = readOnlyEditor();
    editor.setEditable(true, false);
    expect(editor.isEditable).toBe(true);
    expect(hasResizing(editor)).toBe(true);
  });

  test("a resized width is saved in the page JSON", () => {
    const editor = readOnlyEditor();
    editor.setEditable(true, false);
    putCursorIn(editor, "a");
    editor.commands.setCellAttribute("colwidth", [260]);
    expect(cellAttrs(editor)[1][0].colwidth).toEqual([260]);
    expect(JSON.stringify(editor.getJSON())).toContain('"colwidth":[260]');
  });
});
