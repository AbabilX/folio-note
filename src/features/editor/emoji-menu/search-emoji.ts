import { EMOJI_LIST, type EmojiEntry } from "./emoji-list";

export interface EmojiChoice {
  emoji: string;
  name: string;
}

const MENU_LIMIT = 8;
const EXACT = 0;
const PREFIX = 1;
const NONE = 2;

const plain = (word: string) => word.normalize("NFC").toLowerCase().split("_").join("");

function matchOf(entry: EmojiEntry, wanted: string) {
  const exact = entry.words.find((word) => plain(word) === wanted);
  if (exact) return { score: EXACT, name: exact };
  const prefix = entry.words.find((word) => plain(word).startsWith(wanted));
  return prefix ? { score: PREFIX, name: prefix } : { score: NONE, name: "" };
}

function recentPlace(recent: string[], emoji: string): number {
  const place = recent.indexOf(emoji);
  return place === -1 ? recent.length : place;
}

function ranked(query: string, recent: string[]) {
  const wanted = plain(query);
  if (!wanted) return [];
  return EMOJI_LIST.map((entry) => ({ emoji: entry.emoji, ...matchOf(entry, wanted) }))
    .filter((found) => found.score !== NONE)
    .sort((first, second) => recentPlace(recent, first.emoji) - recentPlace(recent, second.emoji) || first.score - second.score);
}

export function searchEmoji(query: string, recent: string[]): EmojiChoice[] {
  return ranked(query, recent)
    .slice(0, MENU_LIMIT)
    .map(({ emoji, name }) => ({ emoji, name }));
}

export function exactEmoji(word: string, recent: string[]): string | null {
  return ranked(word, recent).find((found) => found.score === EXACT)?.emoji ?? null;
}
