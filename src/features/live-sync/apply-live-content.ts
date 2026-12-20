import type { Editor } from "@tiptap/react";
import { parsePageContent } from "../editor/content/parse-page-content";
import { replaceContentOutsideHistory } from "../editor/hooks/load-content";
import { diffBlocks, type BlockDiff } from "./block-diff";
import { jumpDirection, type JumpDirection } from "./changed-jump";
import { clearLiveChanges, markLiveChanges } from "./live-changes-plugin";
import "./live-changes.css";

export interface ChangedSpot {
  element: Element;
  direction: JumpDirection;
}

const SHIMMER_MILLIS = 1600;
const clearTimers = new WeakMap<Editor, ReturnType<typeof setTimeout>>();

function scrollerOf(editor: Editor): Element | null {
  return editor.view.dom.closest(".page-editor");
}

function showChanges(editor: Editor, diff: BlockDiff) {
  clearTimeout(clearTimers.get(editor));
  editor.view.dispatch(markLiveChanges(editor.state.tr, diff));
  const timer = setTimeout(() => {
    if (!editor.isDestroyed) editor.view.dispatch(clearLiveChanges(editor.state.tr));
  }, SHIMMER_MILLIS);
  clearTimers.set(editor, timer);
}

function blockNear(element: Element): Element {
  if (!element.classList.contains("live-removed")) return element;
  return element.nextElementSibling ?? element.previousElementSibling ?? element;
}

function firstChangedSpot(editor: Editor, scroller: Element | null): ChangedSpot | null {
  const element = editor.view.dom.querySelector(".live-changed, .live-removed");
  if (!element || !scroller) return null;
  const direction = jumpDirection(element.getBoundingClientRect(), scroller.getBoundingClientRect());
  return direction ? { element: blockNear(element), direction } : null;
}

export function applyLiveContent(editor: Editor, content: string): ChangedSpot | null {
  const oldDoc = editor.getJSON();
  const newDoc = parsePageContent(content);
  const { from, to } = editor.state.selection;
  const scroller = scrollerOf(editor);
  const scrollTop = scroller?.scrollTop ?? 0;

  replaceContentOutsideHistory(editor, content);
  editor.commands.setTextSelection({ from, to });
  if (scroller) scroller.scrollTop = scrollTop;
  requestAnimationFrame(() => {
    if (scroller) scroller.scrollTop = scrollTop;
  });
  showChanges(editor, diffBlocks(oldDoc, newDoc));
  return firstChangedSpot(editor, scroller);
}
