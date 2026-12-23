import { tagKey } from "../../../lib/tag-key";
import type { PageProperties, PropertiesChange } from "../../../lib/types";

export const EMPTY_PROPERTIES: PageProperties = { tags: [], status: "", date: null, url: null };

export function cleanTag(raw: string): string {
  return raw.trim().replace(/^#/, "").trim().replace(/\s+/g, " ");
}

export function addTags(tags: string[], typed: string): string[] | null {
  const next = [...tags];
  const taken = new Set(tags.map(tagKey));
  for (const tag of typed.split(/[,\n]/).map(cleanTag)) {
    if (!tag || taken.has(tagKey(tag))) continue;
    taken.add(tagKey(tag));
    next.push(tag);
  }
  return next.length > tags.length ? next : null;
}

export function applyChange(properties: PageProperties, change: PropertiesChange): PageProperties {
  const next = { ...properties, ...change };
  return { ...next, date: next.date || null, url: next.url || null };
}

export function isEmptyProperties({ tags, status, date, url }: PageProperties): boolean {
  return tags.length === 0 && !status && !date && !url;
}
