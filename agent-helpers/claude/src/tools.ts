import type { ToolCard, ToolStatus } from "./types";

const CAIRN_PREFIX = "mcp__cairn__";
const CAIRN_READ_TOOLS = ["list_spaces", "list_tree", "list_trash", "search", "grep", "read_page", "read_file", "page_outline"];

export function cairnToolName(name: string): string | undefined {
  return name.startsWith(CAIRN_PREFIX) ? name.slice(CAIRN_PREFIX.length) : undefined;
}

export function kindOf(name: string): string {
  if (["Read", "NotebookRead"].includes(name)) return "read";
  if (["Edit", "MultiEdit", "Write", "NotebookEdit"].includes(name)) return "edit";
  if (["Grep", "Glob", "ToolSearch"].includes(name)) return "search";
  if (["Bash", "PowerShell"].includes(name)) return "execute";
  if (["WebFetch", "WebSearch"].includes(name)) return "fetch";
  const cairn = cairnToolName(name);
  if (cairn) {
    if (CAIRN_READ_TOOLS.includes(cairn)) return "read";
    if (cairn === "trash_node") return "delete";
    if (cairn === "move_node") return "move";
    return "edit";
  }
  return "other";
}

export function titleOf(name: string, input: any): string {
  const cairn = cairnToolName(name);
  if (cairn) return cairn.replace(/_/g, " ");
  if (name === "Bash") return String(input?.command ?? "Run a command");
  if (input?.file_path) return `${name} ${input.file_path}`;
  return name.replace(/^mcp__/, "").replace(/__/g, ": ");
}

export function toolCard(id: string, name: string, input: unknown, status: ToolStatus, output = ""): ToolCard {
  const card: ToolCard = { id, title: titleOf(name, input), kind: kindOf(name), status, input };
  if (output) card.output = output.length > 20000 ? output.slice(0, 20000) + "…" : output;
  const cairn = cairnToolName(name);
  if (cairn) card.cairn_tool = cairn;
  return card;
}

export function resultText(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.map((block: any) => (block?.type === "text" ? String(block.text ?? "") : "")).filter(Boolean).join("\n");
}
