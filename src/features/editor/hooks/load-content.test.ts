import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { buildExtensions } from "../editor-extensions";
import { createSaveScheduler } from "./save-scheduler";
import { editorContent, isUndoThatEmptiesPage, showStoredPage } from "./page-load";
import { replaceContentOutsideHistory } from "./load-content";

const headings = readFileSync("crates/folio-markdown/fixtures/headings.json", "utf8");
const bangla = readFileSync("crates/folio-markdown/fixtures/bangla.json", "utf8");

function openEditor() {
  const saved: string[] = [];
  const scheduler = createSaveScheduler({ delay: 1, save: async (content) => void saved.push(content), onStatus: () => {} });
  const editor = new Editor({
    element: null,
    extensions: buildExtensions(() => {}),
    content: { type: "doc", content: [{ type: "paragraph" }] },
    onUpdate: ({ editor: current }) => scheduler.schedule(editorContent(current)),
  });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return { editor, scheduler, saved };
}

describe("loading content is never an undo step", () => {
  test("undo right after opening a page keeps the page", async () => {
    const { editor, scheduler, saved } = openEditor();
    showStoredPage(editor, headings, scheduler);
    expect(editor.can().undo()).toBe(false);
    editor.commands.undo();
    await scheduler.flush();
    expect(editor.getJSON()).toEqual(JSON.parse(headings));
    expect(saved).toEqual([]);
    editor.destroy();
  });

  test("undo after typing stops at the loaded page", () => {
    const { editor, scheduler } = openEditor();
    showStoredPage(editor, headings, scheduler);
    editor.commands.insertContentAt(1, { type: "text", text: "x" });
    editor.commands.undo();
    editor.commands.undo();
    editor.commands.undo();
    expect(editor.getJSON()).toEqual(JSON.parse(headings));
    editor.destroy();
  });

  test("a live change cannot be undone away, and older edits are forgotten", () => {
    const { editor, scheduler } = openEditor();
    showStoredPage(editor, headings, scheduler);
    editor.commands.insertContentAt(1, { type: "text", text: "x" });
    replaceContentOutsideHistory(editor, bangla);
    expect(editor.can().undo()).toBe(false);
    editor.commands.undo();
    expect(editor.getJSON()).toEqual(JSON.parse(bangla));
    editor.destroy();
  });

  test("replacing content does not trigger a save", async () => {
    const { editor, scheduler, saved } = openEditor();
    replaceContentOutsideHistory(editor, headings);
    await scheduler.flush();
    expect(saved).toEqual([]);
    editor.destroy();
  });

  test("an undo that empties a page that opened with content is refused", () => {
    const { editor } = openEditor();
    replaceContentOutsideHistory(editor, '{"type":"doc","content":[{"type":"paragraph"}]}');
    const undoTransaction = editor.state.tr.setMeta("history$", { redo: false });
    expect(isUndoThatEmptiesPage(editor, undoTransaction, true)).toBe(true);
    expect(isUndoThatEmptiesPage(editor, undoTransaction, false)).toBe(false);
    expect(isUndoThatEmptiesPage(editor, editor.state.tr, true)).toBe(false);
    editor.destroy();
  });
});
