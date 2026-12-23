import type { Editor, Range } from "@tiptap/react";

export function insertDate(editor: Editor, range: Range, date: string) {
  editor.chain().focus().insertContentAt(range, [{ type: "text", text: `@${date} ` }]).run();
}
