import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { DiffPart } from "../../../editor/inline-edit/model/word-diff";
import type { ChangeMark } from "./version-diff";

function positionAt(doc: ProseMirrorNode, path: number[]) {
  let node = doc;
  let position = -1;
  for (const index of path) {
    if (index >= node.childCount) return null;
    position += 1;
    for (let before = 0; before < index; before++) position += node.child(before).nodeSize;
    node = node.child(index);
  }
  return { node, from: position };
}

function removedWord(text: string) {
  return () => {
    const element = document.createElement("del");
    element.className = "vd-word-removed";
    element.textContent = text;
    return element;
  };
}

function wordDecorations(start: number, words: DiffPart[]): Decoration[] {
  let position = start;
  return words.flatMap((part) => {
    if (part.kind === "removed") return [Decoration.widget(position, removedWord(part.text), { side: -1 })];
    const from = position;
    position += part.text.length;
    return part.kind === "added" ? [Decoration.inline(from, position, { class: "vd-word-added" })] : [];
  });
}

export function changeDecorations(doc: ProseMirrorNode, marks: ChangeMark[]): DecorationSet {
  const found = marks.flatMap((mark) => {
    const found = positionAt(doc, mark.path);
    if (!found) return [];
    const { node, from } = found;
    const kind = mark.kind === "replaced" ? "removed" : mark.kind;
    const block = Decoration.node(from, from + node.nodeSize, { class: `vd-block vd-${kind}` });
    return [block, ...wordDecorations(from + 1, mark.words ?? [])];
  });
  return DecorationSet.create(doc, found);
}
