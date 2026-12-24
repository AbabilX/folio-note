import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Selection, TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import { isDatabaseParagraph } from "../database-block/database-paragraphs";
import { currentPick, pickedRange, showPick } from "./block-selection-plugin";
import { isListItem } from "./block-tree";
import { addEmptyBlock } from "./edit-blocks";

function textInside(doc: ProseMirrorNode, from: number, to: number, edge: "start" | "end"): Selection | null {
  const found = edge === "end" ? Selection.findFrom(doc.resolve(to), -1, true) : Selection.findFrom(doc.resolve(from), 1, true);
  return found && found.from > from && found.to < to ? found : null;
}

export function textPlace(doc: ProseMirrorNode, blockPos: number, edge: "start" | "end"): Selection | null {
  const block = doc.nodeAt(blockPos);
  if (!block || isDatabaseParagraph(block)) return null;
  const hasTitle = isListItem(block) || block.type.name === "details";
  const from = hasTitle ? blockPos + 1 : blockPos;
  const to = from + (hasTitle ? block.child(0) : block).nodeSize;
  return textInside(doc, from, to, edge);
}

export function leaveBlocks(state: EditorState, edge: "start" | "end"): Transaction | null {
  const pick = currentPick(state);
  if (!pick) return null;
  const place = textPlace(state.doc, pick.head, edge);
  const tr = place ? state.tr.setSelection(place) : addEmptyBlock(state, pick.head, "after");
  return tr && showPick(tr, null).scrollIntoView();
}

export function selectTextOfBlocks(state: EditorState): Transaction | null {
  const range = pickedRange(state);
  if (!range) return null;
  const first = textInside(state.doc, range.from, range.to, "start");
  const last = textInside(state.doc, range.from, range.to, "end");
  if (!first || !last) return null;
  return showPick(state.tr.setSelection(TextSelection.create(state.doc, first.from, last.to)), null);
}
