import type { Editor } from "@tiptap/core";

function emptyCursorInCallout(editor: Editor) {
  const { empty, $from } = editor.state.selection;
  return empty && $from.parent.type.name === "callout" ? $from : null;
}

export function leaveCalloutAtEnd(editor: Editor): boolean {
  const $from = emptyCursorInCallout(editor);
  if (!$from || $from.parentOffset < $from.parent.content.size) return false;
  const below = $from.after();
  return editor.chain().insertContentAt(below, { type: "paragraph" }).setTextSelection(below + 1).scrollIntoView().run();
}

export function turnCalloutIntoText(editor: Editor): boolean {
  const $from = emptyCursorInCallout(editor);
  if (!$from || $from.parentOffset > 0) return false;
  return editor.commands.setNode("paragraph");
}
