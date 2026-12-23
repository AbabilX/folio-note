import { Fragment, type Node as ProseMirrorNode, type Schema } from "@tiptap/pm/model";
import { isList, isListItem } from "./block-tree";

export interface TurnLine {
  inline: Fragment;
  checked: boolean;
  children: ProseMirrorNode[];
}

function codeToInline(node: ProseMirrorNode): Fragment {
  const { schema } = node.type;
  const parts = node.textContent.split("\n").flatMap((line, index) => {
    const text = line ? [schema.text(line)] : [];
    return index ? [schema.nodes.hardBreak.create(), ...text] : text;
  });
  return Fragment.from(parts);
}

function inlineOf(node: ProseMirrorNode): Fragment {
  return node.type.spec.code ? codeToInline(node) : node.content;
}

export function isTurnable(node: ProseMirrorNode): boolean {
  return node.isTextblock || isList(node) || isListItem(node) || node.type.name === "blockquote";
}

export function linesOf(node: ProseMirrorNode): (TurnLine | ProseMirrorNode)[] {
  if (node.isTextblock) return [{ inline: inlineOf(node), checked: false, children: [] }];
  if (isListItem(node)) return [{ inline: inlineOf(node.child(0)), checked: node.attrs.checked === true, children: node.children.slice(1) }];
  if (isList(node) || node.type.name === "blockquote") return node.children.flatMap(linesOf);
  return [node];
}

function leafText(node: ProseMirrorNode): string {
  if (node.type.name === "hardBreak") return "\n";
  return node.type.name === "mathInline" ? `$${node.attrs.latex}$` : "";
}

export function codeContent(schema: Schema, inline: Fragment): Fragment {
  const text = inline.textBetween(0, inline.size, "", leafText);
  return text ? Fragment.from(schema.text(text)) : Fragment.empty;
}
