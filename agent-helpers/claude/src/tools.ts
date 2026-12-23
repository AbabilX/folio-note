import type { ToolCard, ToolStatus } from "./types";

const NOTES_PREFIXES = ["mcp__folio__", "mcp__cairn__"];
export const FOLIO_READ_TOOLS = [
  "list_spaces", "list_tree", "list_trash", "search", "grep", "read_page", "read_file", "page_outline", "list_tags", "find_pages",
  "read_attachment", "list_icons", "list_essentials", "list_tasks", "backlinks", "recent_pages", "list_templates", "show_preview",
  "read_database",
];

export function folioToolName(name: string): string | undefined {
  const prefix = NOTES_PREFIXES.find((start) => name.startsWith(start));
  return prefix ? name.slice(prefix.length) : undefined;
}

export function kindOf(name: string): string {
  if (["Read", "NotebookRead"].includes(name)) return "read";
  if (["Edit", "MultiEdit", "Write", "NotebookEdit"].includes(name)) return "edit";
  if (["Grep", "Glob", "ToolSearch"].includes(name)) return "search";
  if (["Bash", "PowerShell"].includes(name)) return "execute";
  if (["WebFetch", "WebSearch"].includes(name)) return "fetch";
  const folio = folioToolName(name);
  if (folio) {
    if (FOLIO_READ_TOOLS.includes(folio)) return "read";
    if (folio === "trash_node") return "delete";
    if (folio === "move_node") return "move";
    return "edit";
  }
  return "other";
}

export function titleOf(name: string, input: any): string {
  const folio = folioToolName(name);
  if (folio) return folio.replace(/_/g, " ");
  if (name === "Bash") return String(input?.command ?? "Run a command");
  if (input?.file_path) return `${name} ${input.file_path}`;
  return name.replace(/^mcp__/, "").replace(/__/g, ": ");
}

export function toolCard(id: string, name: string, input: unknown, status: ToolStatus, output = ""): ToolCard {
  const card: ToolCard = { id, title: titleOf(name, input), kind: kindOf(name), status, input };
  if (output) card.output = output.length > 20000 ? output.slice(0, 20000) + "…" : output;
  const folio = folioToolName(name);
  if (folio) card.folio_tool = folio;
  return card;
}

export function resultText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((block: any) => (block?.type === "text" ? String(block.text ?? "") : "")).filter(Boolean).join("\n");
}
