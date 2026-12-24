import type { JSONContent } from "@tiptap/react";

function withSortedKeys(_key: string, value: unknown): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return value;
  const filled = Object.entries(value).filter(([, item]) => item !== null && item !== undefined);
  return Object.fromEntries(filled.sort(([left], [right]) => (left < right ? -1 : 1)));
}

export function comparableBlock(block: JSONContent): string {
  return JSON.stringify(block, withSortedKeys);
}
