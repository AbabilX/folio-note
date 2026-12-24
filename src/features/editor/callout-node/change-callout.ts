import type { EditorState } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { useCalloutMenuStore } from "./callout-menu-store";

function calloutAt(state: EditorState, position: number) {
  const node = state.doc.nodeAt(position);
  return node?.type.name === "callout" ? node : null;
}

export function calloutAtCursor(state: EditorState): number | null {
  const { $from } = state.selection;
  return $from.parent.type.name === "callout" ? $from.before() : null;
}

export function setCalloutIcon(view: EditorView, position: number, icon: string) {
  const node = calloutAt(view.state, position);
  if (!view.editable || !node) return;
  view.dispatch(view.state.tr.setNodeMarkup(position, undefined, { ...node.attrs, icon }));
}

export function openCalloutMenu(view: EditorView, position: number, anchor: Pick<Element, "getBoundingClientRect">) {
  const node = calloutAt(view.state, position);
  if (!view.editable || !node) return;
  useCalloutMenuStore.getState().show({ view, position, icon: node.attrs.icon, rect: anchor.getBoundingClientRect() });
}
