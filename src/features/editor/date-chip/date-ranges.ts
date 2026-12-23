import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { isRealDate } from "../../../components/month-picker/model/calendar-date";
import { searchableText } from "./block-text";

export interface DateRange {
  from: number;
  to: number;
  date: string;
  inOpenTask: boolean;
}

export const DATE_IN_TEXT = /(?<![\p{L}\p{M}\p{N}_.@/\\:#=?&%+-])@(\d{4}-\d{2}-\d{2})(?![\p{L}\p{M}\p{N}_@]|-\d)/gu;

function isInOpenTask(doc: ProseMirrorNode, position: number): boolean {
  const $position = doc.resolve(position);
  for (let depth = $position.depth; depth > 0; depth -= 1) {
    const node = $position.node(depth);
    if (node.type.name === "taskItem") return !node.attrs.checked;
  }
  return false;
}

export function findDateRanges(doc: ProseMirrorNode): DateRange[] {
  const ranges: DateRange[] = [];
  doc.descendants((block, position) => {
    if (block.type.spec.code) return false;
    if (!block.isTextblock) return true;
    for (const match of searchableText(block).matchAll(DATE_IN_TEXT)) {
      if (!isRealDate(match[1])) continue;
      const from = position + 1 + match.index;
      ranges.push({ from, to: from + match[0].length, date: match[1], inOpenTask: isInOpenTask(doc, from) });
    }
    return false;
  });
  return ranges;
}
