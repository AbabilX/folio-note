import type { ContextItem } from "./types";

export function buildPrompt(text: string, context: ContextItem[]): string {
  if (context.length === 0) return text.trim();
  const lines = ["The user attached these (read them with the cairn tools):"];
  for (const item of context) {
    const label = `[${item.kind ?? "page"} ${item.id}] ${item.title || "Untitled"}`;
    if (item.excerpt) {
      lines.push(`- ${label} (selected excerpt):`, '"""', item.excerpt, '"""');
    } else {
      lines.push(`- ${label}`);
    }
  }
  lines.push("", text.trim());
  return lines.join("\n");
}

export function threadTitle(text: string): string {
  const firstLine = text.trim().split("\n")[0].trim();
  return firstLine ? firstLine.slice(0, 60) : "New thread";
}
