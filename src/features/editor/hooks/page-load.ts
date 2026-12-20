import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";
import { replaceContentOutsideHistory } from "./load-content";

interface RemembersContent {
  remember: (content: string) => void;
}

export function editorContent(editor: Editor): string {
  return JSON.stringify(editor.getJSON());
}

export function showStoredPage(editor: Editor, storedContent: string, scheduler: RemembersContent) {
  replaceContentOutsideHistory(editor, storedContent);
  scheduler.remember(editorContent(editor));
}

export function setPageLocked(editor: Editor, locked: boolean) {
  editor.setEditable(!locked, false);
}

export function isUndoThatEmptiesPage(editor: Editor, transaction: Transaction, openedWithContent: boolean): boolean {
  return openedWithContent && transaction.getMeta("history$") !== undefined && editor.isEmpty;
}
