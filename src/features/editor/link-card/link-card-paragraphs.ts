import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { linkCardInfo, type LinkCardInfo } from "./link-card-info";

export interface LinkCardParagraph {
  from: number;
  to: number;
  info: LinkCardInfo;
}

function linkHrefOf(node: ProseMirrorNode): string | null {
  const link = node.marks.find((mark) => mark.type.name === "link");
  return link ? String(link.attrs.href ?? "") : null;
}

export function soleLinkOf(paragraph: ProseMirrorNode): { href: string; text: string } | null {
  let href: string | null = null;
  let text = "";
  let valid = true;
  paragraph.forEach((child) => {
    if (!valid) return;
    const childHref = child.isText ? linkHrefOf(child) : null;
    if (childHref === null) {
      valid = child.isText && !child.text?.trim();
      return;
    }
    if (href !== null && href !== childHref) valid = false;
    href = childHref;
    text += child.text ?? "";
  });
  return valid && href !== null ? { href, text } : null;
}

export function findLinkCardParagraphs(doc: ProseMirrorNode): LinkCardParagraph[] {
  const found: LinkCardParagraph[] = [];
  doc.forEach((block, offset) => {
    if (block.type.name !== "paragraph") return;
    const link = soleLinkOf(block);
    const info = link ? linkCardInfo(link.href, link.text) : null;
    if (info) found.push({ from: offset, to: offset + block.nodeSize, info });
  });
  return found;
}

export function selectionTouches(range: { from: number; to: number }, selectionFrom: number, selectionTo: number): boolean {
  return selectionFrom <= range.to - 1 && selectionTo >= range.from + 1;
}
