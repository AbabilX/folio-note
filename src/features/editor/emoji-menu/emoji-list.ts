import { EMOJI_NAMES } from "../page-title/emoji-names";
import { FACE_WORDS } from "./words/faces";
import { FOOD_WORDS } from "./words/food";
import { HEART_WORDS } from "./words/hearts";
import { NATURE_WORDS } from "./words/nature";
import { OBJECT_WORDS } from "./words/objects";
import { PEOPLE_WORDS } from "./words/people";
import { PLACE_WORDS } from "./words/places";
import { SYMBOL_WORDS } from "./words/symbols";

export interface EmojiEntry {
  emoji: string;
  words: string[];
}

const SOURCES = [FACE_WORDS, HEART_WORDS, PEOPLE_WORDS, NATURE_WORDS, FOOD_WORDS, PLACE_WORDS, OBJECT_WORDS, SYMBOL_WORDS, EMOJI_NAMES];

function mergeWords(): EmojiEntry[] {
  const merged = new Map<string, Set<string>>();
  for (const source of SOURCES) {
    for (const [emoji, text] of Object.entries(source)) {
      const words = merged.get(emoji) ?? new Set<string>();
      text.split(" ").forEach((word) => words.add(word.normalize("NFC")));
      merged.set(emoji, words);
    }
  }
  return [...merged].map(([emoji, words]) => ({ emoji, words: [...words] }));
}

export const EMOJI_LIST = mergeWords();
