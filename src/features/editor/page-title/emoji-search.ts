import { EMOJI_CHOICES } from "./emoji-choices";
import { EMOJI_NAMES } from "./emoji-names";

export function filterEmojis(query: string): string[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return EMOJI_CHOICES;
  return EMOJI_CHOICES.filter((emoji) => (EMOJI_NAMES[emoji] ?? "").includes(wanted));
}
