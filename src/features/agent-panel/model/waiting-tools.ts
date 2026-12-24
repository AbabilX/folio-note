import type { ReplyPart } from "./types";

export function waitingToolIds(parts: ReplyPart[]): Set<string> {
  return new Set(parts.flatMap((part) => (part.type === "permission" && part.answer === "" ? [part.request.tool.id] : [])));
}
