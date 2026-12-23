import { tagKey } from "../../../lib/tag-key";
import type { TagCount } from "../../../lib/types";

export interface TagView {
  tags: TagCount[];
  chosen: string | null;
}

export function readTagQuery(query: string): string | null {
  const text = query.trim();
  if (!text.startsWith("#")) return null;
  return text.slice(1).trim().replace(/\s+/g, " ").toLowerCase();
}

export function tagView(all: TagCount[], wanted: string): TagView {
  const key = tagKey(wanted);
  const exact = all.find((item) => tagKey(item.tag) === key);
  if (exact) return { tags: [], chosen: exact.tag };
  return { tags: all.filter((item) => tagKey(item.tag).includes(key)), chosen: null };
}
