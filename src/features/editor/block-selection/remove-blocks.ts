import type { Transaction } from "@tiptap/pm/state";
import { isList } from "./block-tree";
import { joinListsAt } from "./place-blocks";

export function removeBlocks(tr: Transaction, from: number, to: number): number {
  const $from = tr.doc.resolve(from);
  const container = $from.parent;
  if (container.canReplace($from.index(), tr.doc.resolve(to).index())) {
    tr.delete(from, to);
    const stepsBefore = tr.steps.length;
    joinListsAt(tr, from);
    return tr.mapping.slice(stepsBefore).map(from);
  }
  if (isList(container)) return removeBlocks(tr, $from.before(), $from.after());
  tr.replaceWith(from, to, tr.doc.type.schema.nodes.paragraph.create());
  return from;
}
