import type { EditorState, Transaction } from "@tiptap/pm/state";
import type { Range } from "@tiptap/react";

export function withoutLeftoverSlash(state: EditorState, range: Range, openedByPlus: boolean): Transaction | null {
  if (!openedByPlus || state.doc.textBetween(range.from, range.to) !== "/") return null;
  return state.tr.delete(range.from, range.to).setMeta("addToHistory", false);
}
