import { Extension, type Editor } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import { useTreeStore } from "../../../stores/tree-store";
import { insertMention, mentionNodes } from "./insert-mention";
import { findPageByTitle, splitWikiLinks, trailingWikiTitle } from "./wiki-link";

const END_OF_LINK = "]";
const LEAF_PLACEHOLDER = "\ufffc";

function closeTypedLink(editor: Editor, view: EditorView, from: number, to: number, text: string): boolean {
  if (text !== END_OF_LINK || from !== to) return false;
  const $from = view.state.doc.resolve(from);
  if ($from.parent.type.spec.code || $from.marks().some((mark) => mark.type.name === "code")) return false;
  const before = $from.parent.textBetween(0, $from.parentOffset, undefined, LEAF_PLACEHOLDER);
  const open = trailingWikiTitle(before);
  const page = open && findPageByTitle(useTreeStore.getState().nodes, open.title);
  if (!open || !page) return false;
  insertMention(editor, { from: from - (before.length - open.start), to }, page);
  return true;
}

function pasteLinks(editor: Editor, text: string): boolean {
  if (!text.includes("[[") || text.includes("\n") || editor.isActive("codeBlock")) return false;
  const parts = splitWikiLinks(text, useTreeStore.getState().nodes);
  if (!parts.some((part) => part.kind === "page")) return false;
  const content = parts.flatMap((part) => (part.kind === "page" ? mentionNodes(part.page) : [{ type: "text", text: part.text }]));
  return editor.chain().focus().insertContent(content).run();
}

export const WikiLink = Extension.create({
  name: "wikiLink",

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("wikiLink"),
        props: {
          handleTextInput: (view, from, to, text) => closeTypedLink(editor, view, from, to, text),
          handlePaste: (_view, event) => pasteLinks(editor, event.clipboardData?.getData("text/plain") ?? ""),
        },
      }),
    ];
  },
});
