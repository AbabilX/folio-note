import type { EditorView } from "@tiptap/pm/view";
import { changeKeepingToggles, focusPage } from "../block-selection/apply-block-change";
import { currentPick, pickedRange, showPick } from "../block-selection/block-selection-plugin";
import { addEmptyBlock } from "../block-selection/edit-blocks";

export function addLineWithSlashMenu(view: EditorView, blockPos: number, side: "before" | "after") {
  const tr = view.editable ? addEmptyBlock(view.state, blockPos, side, "/") : null;
  if (!tr) return;
  focusPage(view);
  changeKeepingToggles(view, showPick(tr, null).scrollIntoView());
}

export function addLineBelowPick(view: EditorView) {
  const range = pickedRange(view.state);
  if (!range || !currentPick(view.state)) return;
  addLineWithSlashMenu(view, range.to - range.nodes[range.nodes.length - 1].nodeSize, "after");
}
