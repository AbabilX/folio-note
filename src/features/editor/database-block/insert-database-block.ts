import type { Editor, JSONContent } from "@tiptap/core";
import { insertBlock } from "../slash-menu/block-inserts";
import { databaseHref } from "./database-href";

const EMPTY_LINE: JSONContent = { type: "paragraph" };

export function insertDatabaseBlock(editor: Editor, databaseId: number, title: string) {
  const text = title || "Untitled";
  const line: JSONContent = { type: "paragraph", content: [{ type: "text", text, marks: [{ type: "link", attrs: { href: databaseHref(databaseId) } }] }] };
  const { doc, selection } = editor.state;
  const isLast = selection.$from.index(0) === doc.childCount - 1;
  const sizeOfLine = text.length + 2;
  insertBlock(editor.chain().focus(), isLast ? [line, EMPTY_LINE] : line, sizeOfLine + 1, true).run();
}
