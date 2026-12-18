import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { Editor } from "@tiptap/core";
import { buildExtensions } from "../editor-extensions";
import { createSaveScheduler } from "./save-scheduler";
import { editorContent, setPageLocked, showStoredPage } from "./page-load";

const fixturesFolder = "crates/folio-markdown/fixtures";
const fixtureFiles = readdirSync(fixturesFolder).filter((name) => name.endsWith(".json") && name !== "empty.json");

function openEditor() {
  const saved: string[] = [];
  const scheduler = createSaveScheduler({ delay: 1, save: async (content) => void saved.push(content), onStatus: () => {} });
  const editor = new Editor({
    element: null,
    editable: false,
    extensions: buildExtensions(() => {}),
    content: { type: "doc", content: [{ type: "paragraph" }] },
    onUpdate: ({ editor: current }) => scheduler.schedule(editorContent(current)),
  });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return { editor, scheduler, saved };
}

describe("opening a stored page", () => {
  for (const file of fixtureFiles) {
    test(`${file} opens unchanged and is not saved`, async () => {
      const stored = readFileSync(`${fixturesFolder}/${file}`, "utf8");
      const { editor, scheduler, saved } = openEditor();
      showStoredPage(editor, stored, scheduler);
      setPageLocked(editor, false);
      setPageLocked(editor, true);
      setPageLocked(editor, false);
      await scheduler.flush();
      expect(saved).toEqual([]);
      expect(editor.getJSON()).toEqual(JSON.parse(stored));
      editor.destroy();
    });
  }

  test("typing after opening saves the edit", async () => {
    const { editor, scheduler, saved } = openEditor();
    showStoredPage(editor, readFileSync(`${fixturesFolder}/headings.json`, "utf8"), scheduler);
    setPageLocked(editor, false);
    editor.commands.insertContentAt(1, { type: "text", text: "x" });
    await scheduler.flush();
    expect(saved.length).toBe(1);
    editor.destroy();
  });
});
