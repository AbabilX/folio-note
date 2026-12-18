import { Plugin, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { mentionRangeAround } from "./mention-ranges";
import { mentionRanges } from "./mention-view-plugin";

function cursorPosition(state: EditorState): number | null {
  const { selection } = state;
  return selection.empty ? selection.from : null;
}

export function keyTransaction(state: EditorState, key: string): Transaction | null {
  const position = cursorPosition(state);
  if (position === null) return null;
  const ranges = mentionRanges(state);
  const before = mentionRangeAround(ranges, position, "before");
  const after = mentionRangeAround(ranges, position, "after");
  if (key === "Backspace" && before) return state.tr.delete(before.from, before.to);
  if (key === "Delete" && after) return state.tr.delete(after.from, after.to);
  if (key === "ArrowLeft" && before) return state.tr.setSelection(TextSelection.create(state.doc, before.from));
  if (key === "ArrowRight" && after) return state.tr.setSelection(TextSelection.create(state.doc, after.to));
  return null;
}

function handleKeyDown(view: EditorView, event: KeyboardEvent): boolean {
  if (event.shiftKey || event.altKey || event.metaKey || event.ctrlKey) return false;
  const transaction = keyTransaction(view.state, event.key);
  if (!transaction) return false;
  view.dispatch(transaction);
  return true;
}

export function textInputTransaction(state: EditorState, from: number, to: number, text: string): Transaction | null {
  if (from !== to) return null;
  const mention = mentionRangeAround(mentionRanges(state), from, "before");
  if (!mention) return null;
  const transaction = state.tr.insertText(text, mention.to);
  const linkType = state.schema.marks.link;
  if (linkType) transaction.removeMark(mention.to, mention.to + text.length, linkType);
  return transaction.setSelection(TextSelection.create(transaction.doc, mention.to + text.length));
}

function handleTextInput(view: EditorView, from: number, to: number, text: string): boolean {
  const transaction = textInputTransaction(view.state, from, to, text);
  if (!transaction) return false;
  view.dispatch(transaction);
  return true;
}

export function mentionKeysPlugin() {
  return new Plugin({ props: { handleKeyDown, handleTextInput } });
}
