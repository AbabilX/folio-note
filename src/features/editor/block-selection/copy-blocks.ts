import type { Editor } from "@tiptap/core";
import type { Slice } from "@tiptap/pm/model";
import type { EditorView } from "@tiptap/pm/view";
import { applyBlockChange } from "./apply-block-change";
import { lineAfterBlocks, pasteBlocks, sliceOfBlocks } from "./block-clipboard";
import type { BlockRange } from "./block-range";
import { currentPick, pickedRange, showPick } from "./block-selection-plugin";
import { deleteBlocks } from "./edit-blocks";
import { textPlace } from "./leave-blocks";

const COPIED_BLOCKS_MARK = "data-folio-blocks";

export function markdownOfBlocks(editor: Editor, range: BlockRange): string {
  const content = sliceOfBlocks(range).content.toJSON();
  return editor.markdown?.serialize({ type: "doc", content }) ?? "";
}

export function htmlOfBlocks(view: EditorView, range: BlockRange): string {
  const { dom } = view.serializeForClipboard(sliceOfBlocks(range));
  dom.firstElementChild?.setAttribute(COPIED_BLOCKS_MARK, "");
  return dom.innerHTML;
}

export function copyBlocks(editor: Editor, view: EditorView, event: ClipboardEvent): boolean {
  const range = pickedRange(view.state);
  if (!range || !event.clipboardData) return false;
  event.preventDefault();
  event.clipboardData.clearData();
  event.clipboardData.setData("text/html", htmlOfBlocks(view, range));
  event.clipboardData.setData("text/plain", markdownOfBlocks(editor, range));
  return true;
}

export function cutBlocks(editor: Editor, view: EditorView, event: ClipboardEvent): boolean {
  if (!view.editable || !copyBlocks(editor, view, event)) return false;
  applyBlockChange(view, deleteBlocks(view.state, pickedRange(view.state)!));
  return true;
}

function continueTyping(view: EditorView) {
  const pick = currentPick(view.state);
  const place = pick && textPlace(view.state.doc, pick.head, "end");
  if (place) view.dispatch(showPick(view.state.tr.setSelection(place), null).scrollIntoView());
}

export function handleBlockPaste(view: EditorView, event: ClipboardEvent, slice: Slice): boolean {
  const data = event.clipboardData;
  if (!view.editable || !data || data.types.length === 0) return false;
  const wasPicking = currentPick(view.state) !== null;
  const change = data.getData("text/html").includes(COPIED_BLOCKS_MARK) ? pasteBlocks(view.state, slice) : null;
  if (change) {
    applyBlockChange(view, change);
    if (!wasPicking) continueTyping(view);
    return true;
  }
  const line = lineAfterBlocks(view.state);
  if (line) view.dispatch(line);
  return false;
}
