import type { ReplyPart } from "./types";

export function liveThoughtIndex(parts: ReplyPart[], running: boolean): number {
  const last = parts.length - 1;
  if (!running || last < 0) return -1;
  return parts[last].type === "thought" ? last : -1;
}
