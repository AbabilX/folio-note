import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";

export function selectCodeBlockContent(editor: Editor): boolean {
  const { selection, doc } = editor.state;
  const { $from, $to } = selection;
  if ($from.parent.type.name !== "codeBlock" || !$from.sameParent($to)) return false;
  const start = $from.start();
  const end = $from.end();
  if (start === end) return false;
  if (selection.from === start && selection.to === end) return false;
  editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(doc, start, end)));
  return true;
}
