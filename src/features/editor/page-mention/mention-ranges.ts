import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { pageIdFromMentionHref } from "./mention-href";

export interface MentionRange {
  from: number;
  to: number;
  pageId: number;
}

type ReadHref = (href: string) => number | null;

function pageIdOfText(node: ProseMirrorNode, idOf: ReadHref): number | null {
  const link = node.marks.find((mark) => mark.type.name === "link");
  return link ? idOf(String(link.attrs.href ?? "")) : null;
}

/** The web viewer reads links between the items of a shared folder with an `idOf` of its own. */
export function findMentionRanges(doc: ProseMirrorNode, idOf: ReadHref = pageIdFromMentionHref): MentionRange[] {
  const ranges: MentionRange[] = [];
  doc.descendants((node, position) => {
    if (!node.isText) return true;
    const pageId = pageIdOfText(node, idOf);
    if (pageId === null) return false;
    const last = ranges[ranges.length - 1];
    if (last && last.to === position && last.pageId === pageId) last.to = position + node.nodeSize;
    else ranges.push({ from: position, to: position + node.nodeSize, pageId });
    return false;
  });
  return ranges;
}

export function mentionRangeAround(ranges: MentionRange[], position: number, side: "before" | "after"): MentionRange | null {
  const found = ranges.find((range) =>
    side === "before" ? range.from < position && position <= range.to : range.from <= position && position < range.to,
  );
  return found ?? null;
}
