import { closeHistory } from "@tiptap/pm/history";
import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { currentPick, showPick } from "./block-selection-plugin";
import type { BlockPick } from "./block-range";
import type { BlockChange } from "./move-blocks";
import { openToggles, reopenToggles } from "./open-toggles";

export interface DispatchView {
  state: EditorState;
  dispatch: (tr: Transaction) => void;
}

export function dispatchAsOneStep(view: DispatchView, tr: Transaction) {
  view.dispatch(closeHistory(tr));
  view.dispatch(closeHistory(view.state.tr));
}

export function scrollToPick(view: EditorView) {
  const pick = currentPick(view.state);
  const element = pick && (view.nodeDOM(pick.head) as HTMLElement | null);
  element?.scrollIntoView?.({ block: "nearest" });
}

export function changeKeepingToggles(view: EditorView, tr: Transaction) {
  const open = openToggles(view);
  dispatchAsOneStep(view, tr);
  reopenToggles(view, open);
}

export function applyBlockChange(view: EditorView, change: BlockChange | null) {
  if (!change || !view.editable) return;
  changeKeepingToggles(view, showPick(change.tr, change.pick));
  scrollToPick(view);
}

function withoutSelectedText({ tr, selection }: EditorState): Transaction {
  const cursor = selection.empty ? null : Selection.findFrom(selection.$head, -1, true);
  return cursor ? tr.setSelection(TextSelection.create(tr.doc, cursor.head)) : tr;
}

export function pickBlocks(view: DispatchView, pick: BlockPick | null) {
  view.dispatch(showPick(pick ? withoutSelectedText(view.state) : view.state.tr, pick));
}

export function focusPage(view: EditorView) {
  if (view.editable) view.focus();
  else view.dom.focus({ preventScroll: true });
}
