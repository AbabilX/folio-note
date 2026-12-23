import { Plugin, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { mentionRangeAround } from "../page-mention/mention-ranges";
import type { DateRange } from "./date-ranges";
import { dateRanges } from "./date-view-plugin";
import { openBesideCursor } from "./open-date-menu";

const STARTS_A_WORD = /^[\p{L}\p{M}\p{N}_@]/u;

function rangeAround(state: EditorState, position: number, side: "before" | "after"): DateRange | null {
  const ranges = dateRanges(state).map((range) => ({ ...range, pageId: 0 }));
  return mentionRangeAround(ranges, position, side) as DateRange | null;
}

export function dateKeyTransaction(state: EditorState, key: string): Transaction | null {
  if (!state.selection.empty) return null;
  const before = rangeAround(state, state.selection.from, "before");
  const after = rangeAround(state, state.selection.from, "after");
  if (key === "Backspace" && before) return state.tr.delete(before.from, before.to);
  if (key === "Delete" && after) return state.tr.delete(after.from, after.to);
  if (key === "ArrowLeft" && before) return state.tr.setSelection(TextSelection.create(state.doc, before.from));
  if (key === "ArrowRight" && after) return state.tr.setSelection(TextSelection.create(state.doc, after.to));
  return null;
}

export function dateTextInputTransaction(state: EditorState, from: number, to: number, text: string): Transaction | null {
  if (from !== to || !STARTS_A_WORD.test(text)) return null;
  if (!dateRanges(state).some((range) => range.to === from)) return null;
  return state.tr.insertText(` ${text}`, from);
}

function handleKeyDown(view: EditorView, event: KeyboardEvent): boolean {
  if (event.shiftKey || event.metaKey || event.ctrlKey) return false;
  if (event.altKey) return event.key === "ArrowDown" && openBesideCursor(view);
  const transaction = dateKeyTransaction(view.state, event.key);
  if (!transaction) return false;
  view.dispatch(transaction);
  return true;
}

export function dateKeysPlugin() {
  return new Plugin({
    props: {
      handleKeyDown,
      handleTextInput: (view, from, to, text) => {
        const transaction = dateTextInputTransaction(view.state, from, to, text);
        if (!transaction) return false;
        view.dispatch(transaction);
        return true;
      },
    },
  });
}
