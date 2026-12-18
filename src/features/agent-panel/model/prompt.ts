import type { ContextItem } from "./types";

const NOTE = "You are helping inside Cairn, the user's notes app. Use the cairn tools to find, read and change notes. Answer briefly.";

export function buildPrompt(text: string, context: ContextItem[]): string {
  const lines = [NOTE];
  if (context.length > 0) {
    lines.push("", "The user attached these (read them with read_page):");
    for (const item of context) lines.push(`- [${item.kind ?? "page"} ${item.id}] ${item.title || "Untitled"}`);
  }
  lines.push("", text.trim());
  return lines.join("\n");
}

export function threadTitle(text: string): string {
  const firstLine = text.trim().split("\n")[0].trim();
  return firstLine ? firstLine.slice(0, 60) : "New thread";
}
