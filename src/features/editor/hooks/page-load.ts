import type { Editor } from "@tiptap/core";
import { parsePageContent } from "../content/parse-page-content";

interface RemembersContent {
  remember: (content: string) => void;
}

export function editorContent(editor: Editor): string {
  return JSON.stringify(editor.getJSON());
}

export function showStoredPage(editor: Editor, storedContent: string, scheduler: RemembersContent) {
  editor.commands.setContent(parsePageContent(storedContent) ?? "", { emitUpdate: false });
  scheduler.remember(editorContent(editor));
}

export function setPageLocked(editor: Editor, locked: boolean) {
  editor.setEditable(!locked, false);
}
