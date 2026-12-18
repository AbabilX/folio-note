import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { pageIdFromMentionHref } from "./mention-href";

export interface MentionRange {
  from: number;
  to: number;
  pageId: number;
}

function pageIdOfText(node: ProseMirrorNode): number | null {
  const link = node.marks.find((mark) => mark.type.name === "link");
  return link ? pageIdFromMentionHref(String(link.attrs.href ?? "")) : null;
}

export function findMentionRanges(doc: ProseMirrorNode): MentionRange[] {
  const ranges: MentionRange[] = [];
  doc.descendants((node, position) => {
    if (!node.isText) return true;
    const pageId = pageIdOfText(node);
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
