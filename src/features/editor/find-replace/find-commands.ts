import type { Editor } from "@tiptap/react";
import { matchNearPosition, stepIndex } from "./find-matches";
import { findPluginKey, type FindChange, type FindState } from "./find-plugin";

const EMPTY_VIEW = { query: "", caseSensitive: false, matches: [], current: -1 };

export function readFindState(editor: Editor): Pick<FindState, "query" | "caseSensitive" | "matches" | "current"> {
  return findPluginKey.getState(editor.state) ?? EMPTY_VIEW;
}

function applyChange(editor: Editor, change: FindChange) {
  editor.view.dispatch(editor.state.tr.setMeta(findPluginKey, change).setMeta("addToHistory", false));
}

export function scrollToCurrentMatch(editor: Editor) {
  const { matches, current } = readFindState(editor);
  const match = matches[current];
  if (!match) return;
  const { node } = editor.view.domAtPos(match.from);
  const element = node instanceof Element ? node : node.parentElement;
  element?.scrollIntoView({ block: "center" });
}

export function searchFor(editor: Editor, query: string, caseSensitive: boolean) {
  applyChange(editor, { query, caseSensitive, current: 0 });
  const { matches } = readFindState(editor);
  applyChange(editor, { current: matchNearPosition(matches, editor.state.selection.from) });
  scrollToCurrentMatch(editor);
}

export function goToMatch(editor: Editor, step: 1 | -1) {
  const { matches, current } = readFindState(editor);
  applyChange(editor, { current: stepIndex(current, matches.length, step) });
  scrollToCurrentMatch(editor);
}

export function clearFind(editor: Editor) {
  if (editor.isDestroyed) return;
  const { matches, current } = readFindState(editor);
  const match = matches[current];
  applyChange(editor, { query: "" });
  if (match) editor.chain().focus().setTextSelection(match).run();
}

export function replaceCurrentMatch(editor: Editor, replacement: string) {
  const { matches, current } = readFindState(editor);
  const match = matches[current];
  if (!match || !editor.isEditable) return;
  editor.commands.command(({ tr }) => {
    tr.insertText(replacement, match.from, match.to);
    return true;
  });
  const after = readFindState(editor).matches;
  applyChange(editor, { current: matchNearPosition(after, match.from + replacement.length) });
  scrollToCurrentMatch(editor);
}

export function replaceAllMatches(editor: Editor, replacement: string): number {
  const { matches } = readFindState(editor);
  if (matches.length === 0 || !editor.isEditable) return 0;
  editor.commands.command(({ tr }) => {
    [...matches].reverse().forEach((match) => tr.insertText(replacement, match.from, match.to));
    return true;
  });
  return matches.length;
}
