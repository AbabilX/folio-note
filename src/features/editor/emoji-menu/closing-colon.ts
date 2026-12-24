import type { EditorState } from "@tiptap/pm/state";
import { emojiAllowedAt, isEmojiQuery } from "./emoji-rules";
import { exactEmoji } from "./search-emoji";

const OPEN_WORD = /:([^\s:]+)$/;
const LOOK_BACK = 40;

export function closingColonTransaction(state: EditorState, from: number, to: number, text: string, recent: string[]) {
  if (text !== ":" || from !== to) return null;
  const $from = state.doc.resolve(from);
  const before = $from.parent.textBetween(Math.max(0, $from.parentOffset - LOOK_BACK), $from.parentOffset, "\n", "\n");
  const word = OPEN_WORD.exec(before)?.[1];
  if (!word || !isEmojiQuery(word)) return null;
  const colon = from - word.length - 1;
  if (!emojiAllowedAt(state, colon, from)) return null;
  const emoji = exactEmoji(word, recent);
  return emoji ? { emoji, colon, transaction: state.tr.insertText(emoji, colon, to) } : null;
}
