import { tagKey } from "../../../lib/tag-key";
import type { PageProperties, PropertiesChange } from "../../../lib/types";

export type PendingChange = (current: PageProperties) => PropertiesChange;

export function pendingChange(change: PropertiesChange, shown: PageProperties): PendingChange {
  const { tags } = change;
  if (!tags) return () => change;
  const before = new Set(shown.tags.map(tagKey));
  const after = new Set(tags.map(tagKey));
  const added = tags.filter((tag) => !before.has(tagKey(tag)));
  const removed = new Set([...before].filter((key) => !after.has(key)));
  return (current) => {
    const kept = current.tags.filter((tag) => !removed.has(tagKey(tag)));
    const present = new Set(kept.map(tagKey));
    return { ...change, tags: [...kept, ...added.filter((tag) => !present.has(tagKey(tag)))] };
  };
}
