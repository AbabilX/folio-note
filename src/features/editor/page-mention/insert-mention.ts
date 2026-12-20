import type { Editor, JSONContent, Range } from "@tiptap/react";
import type { TreeNode } from "../../../lib/types";
import { mentionHref } from "./mention-href";

export function mentionNodes(page: TreeNode): JSONContent[] {
  const title = page.title || "Untitled";
  const link = { type: "link", attrs: { href: mentionHref(page.id) } };
  return [
    { type: "text", text: title, marks: [link] },
    { type: "text", text: " " },
  ];
}

export function insertMention(editor: Editor, range: Range, page: TreeNode) {
  editor.chain().focus().insertContentAt(range, mentionNodes(page)).run();
}
