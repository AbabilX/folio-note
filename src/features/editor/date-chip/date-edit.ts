import type { EditorState, Transaction } from "@tiptap/pm/state";
import { findDateRanges, type DateRange } from "./date-ranges";

type Target = Pick<DateRange, "from" | "date">;

function removalStart(state: EditorState, range: DateRange): { from: number; to: number } {
  const $from = state.doc.resolve(range.from);
  const block = $from.parent;
  const start = $from.parentOffset;
  const end = start + (range.to - range.from);
  const before = block.textBetween(Math.max(0, start - 1), start, undefined, "\ufffc");
  const after = block.textBetween(end, Math.min(block.content.size, end + 1), undefined, "\ufffc");
  if (before === " " && (after === "" || after === " ")) return { from: range.from - 1, to: range.to };
  if (before === "" && after === " ") return { from: range.from, to: range.to + 1 };
  return { from: range.from, to: range.to };
}

export function dateChangeTransaction(state: EditorState, target: Target, next: string | null): Transaction | null {
  const range = findDateRanges(state.doc).find((found) => found.from === target.from && found.date === target.date);
  if (!range) return null;
  if (next !== null) return state.tr.insertText(`@${next}`, range.from, range.to);
  const { from, to } = removalStart(state, range);
  return state.tr.delete(from, to);
}
