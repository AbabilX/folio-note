import type { EditorState, Transaction } from "@tiptap/pm/state";
import { databaseHref } from "./database-href";
import { findDatabaseBlocks } from "./database-paragraphs";

export function viewChoiceTransaction(state: EditorState, key: string, viewId: number): Transaction | null {
  const block = findDatabaseBlocks(state.doc).find((found) => found.key === key);
  if (!block || block.viewId === viewId) return null;
  const tr = state.tr.setMeta("addToHistory", false);
  state.doc.nodesBetween(block.from, block.to, (node, position) => {
    const link = node.marks.find((mark) => mark.type.name === "link");
    if (link) tr.addMark(position, position + node.nodeSize, link.type.create({ ...link.attrs, href: databaseHref(block.databaseId, viewId) }));
  });
  return tr;
}
