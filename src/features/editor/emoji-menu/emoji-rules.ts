import type { EditorState } from "@tiptap/pm/state";

const LETTER = /\p{L}/gu;
const EMOJI_WORD = /^[\p{L}\p{M}\p{N}_\u200c\u200d]+$/u;
const BEFORE_A_WORD = /^[\s(["'“‘]?$/;
const MINIMUM_LETTERS = 2;

export function isEmojiQuery(query: string): boolean {
  return EMOJI_WORD.test(query) && (query.match(LETTER)?.length ?? 0) >= MINIMUM_LETTERS;
}

function inCodeOrLink(state: EditorState, from: number, to: number): boolean {
  const $from = state.doc.resolve(from);
  if ($from.parent.type.spec.code) return true;
  const marks = [state.schema.marks.code, state.schema.marks.link];
  return marks.some((mark) => mark && state.doc.rangeHasMark(from, to, mark));
}

export function emojiAllowedAt(state: EditorState, from: number, to: number): boolean {
  const start = state.doc.resolve(from).start();
  const before = from > start ? state.doc.textBetween(from - 1, from, "\n", "\n") : "";
  return BEFORE_A_WORD.test(before) && !inCodeOrLink(state, from, to);
}
