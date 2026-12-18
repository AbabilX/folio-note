import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { TextSelection, type EditorState, type Transaction } from "@tiptap/pm/state";
import type { ClickDecision } from "./click-decision";

export function blockStarts(doc: ProseMirrorNode): number[] {
  const starts: number[] = [];
  doc.forEach((_node, offset) => starts.push(offset));
  return starts;
}

export function clickTransaction(state: EditorState, decision: ClickDecision): Transaction | null {
  if (decision.action === "none") return null;
  const start = blockStarts(state.doc)[decision.index] ?? state.doc.content.size;
  const paragraph = state.schema.nodes.paragraph.create();
  const tr = decision.action === "insert" ? state.tr.insert(start, paragraph) : state.tr;
  return tr.setSelection(TextSelection.create(tr.doc, start + 1)).scrollIntoView();
}
