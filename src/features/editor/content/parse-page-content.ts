import type { JSONContent } from "@tiptap/react";

export function parsePageContent(content: string): JSONContent | null {
  if (!content) return null;
  try {
    const parsed = JSON.parse(content);
    return parsed && parsed.type === "doc" ? parsed : null;
  } catch {
    return null;
  }
}
