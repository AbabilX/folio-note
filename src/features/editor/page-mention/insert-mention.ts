import type { Editor, Range } from "@tiptap/react";
import type { TreeNode } from "../../../lib/types";
import { mentionHref } from "./mention-href";

export function insertMention(editor: Editor, range: Range, page: TreeNode) {
  const title = page.title || "Untitled";
  const link = { type: "link", attrs: { href: mentionHref(page.id) } };
  editor
    .chain()
    .focus()
    .insertContentAt(range, [
      { type: "text", text: title, marks: [link] },
      { type: "text", text: " " },
    ])
    .run();
}
