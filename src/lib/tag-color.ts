import { tagKey } from "./tag-key";

export const TAG_COLORS = ["#e5484d", "#ee7b30", "#c99a06", "#2f9e5b", "#1e9aa8", "#3b6ef5", "#7c5cf0", "#d1477a"];

const HASH_LIMIT = 1_000_003;

export function tagColor(tag: string): string {
  let hash = 0;
  for (const letter of tagKey(tag)) {
    hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % HASH_LIMIT;
  }
  return TAG_COLORS[hash % TAG_COLORS.length];
}
