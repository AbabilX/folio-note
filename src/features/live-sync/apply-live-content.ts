import type { Editor } from "@tiptap/react";
import { parsePageContent } from "../editor/content/parse-page-content";
import { changedBlockIndexes } from "./block-diff";

const HIGHLIGHT_CLASS = "live-changed";
const HIGHLIGHT_MILLIS = 1600;

function scrollerOf(editor: Editor): Element | null {
  return editor.view.dom.closest(".page-editor");
}

function highlightBlocks(editor: Editor, indexes: number[]) {
  const blocks = indexes.map((index) => editor.view.dom.children[index]).filter((block): block is Element => Boolean(block));
  for (const block of blocks) block.classList.add(HIGHLIGHT_CLASS);
  setTimeout(() => {
    for (const block of blocks) block.classList.remove(HIGHLIGHT_CLASS);
  }, HIGHLIGHT_MILLIS);
}

export function applyLiveContent(editor: Editor, content: string) {
  const oldDoc = editor.getJSON();
  const newDoc = parsePageContent(content);
  const { from, to } = editor.state.selection;
  const scroller = scrollerOf(editor);
  const scrollTop = scroller?.scrollTop ?? 0;

  editor.commands.setContent(newDoc ?? "", { emitUpdate: false });
  editor.commands.setTextSelection({ from, to });
  if (scroller) scroller.scrollTop = scrollTop;
  requestAnimationFrame(() => {
    if (scroller) scroller.scrollTop = scrollTop;
  });
  highlightBlocks(editor, changedBlockIndexes(oldDoc, newDoc));
}
