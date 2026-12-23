import { tagKey } from "../../../lib/tag-key";
import type { TagCount } from "../../../lib/types";
import { cleanTag } from "./properties-model";

export type TagKeyAction = "commit" | "remove-last" | "next" | "previous" | null;

interface TypedKey {
  key: string;
  isComposing: boolean;
  keyCode: number;
  repeat?: boolean;
}

const COMPOSING_KEY_CODE = 229;
const SUGGESTION_LIMIT = 6;

export function tagKeyAction({ key, isComposing, keyCode, repeat }: TypedKey, draft: string): TagKeyAction {
  if (isComposing || keyCode === COMPOSING_KEY_CODE) return null;
  if (key === "Enter" || key === ",") return "commit";
  if (key === "Backspace" && draft === "") return repeat ? null : "remove-last";
  if (key === "ArrowDown") return "next";
  return key === "ArrowUp" ? "previous" : null;
}

export function suggestTags(all: TagCount[], chosen: string[], draft: string): string[] {
  const wanted = tagKey(cleanTag(draft));
  const taken = new Set(chosen.map(tagKey));
  return all
    .map((item) => item.tag)
    .filter((tag) => !taken.has(tagKey(tag)) && tagKey(tag).includes(wanted))
    .slice(0, SUGGESTION_LIMIT);
}
