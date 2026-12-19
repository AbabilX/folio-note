import type { ToolCard } from "./agent-types";
import { isLegacyAskQuestionError } from "./question";
import type { ReplyPart } from "./types";

const EXPLORE_TOOLS = new Set(["list_spaces", "list_tree", "list_trash", "search", "grep", "read_page", "read_file", "page_outline"]);

export type GroupedReplyItem =
  | { kind: "part"; part: ReplyPart; index: number }
  | { kind: "explored"; key: string; tools: ToolCard[]; label: string; running: boolean };

function isExplorable(tool: ToolCard): boolean {
  if (tool.status === "failed" || tool.status === "declined") return false;
  if (tool.folio_tool) return EXPLORE_TOOLS.has(tool.folio_tool);
  return tool.kind === "read" || tool.kind === "search";
}

function plural(count: number, singular: string, pluralWord: string): string {
  return `${count} ${count === 1 ? singular : pluralWord}`;
}

export function exploredSummary(tools: ToolCard[]): string {
  let pages = 0;
  let files = 0;
  let searches = 0;
  let lists = 0;
  for (const tool of tools) {
    if (tool.folio_tool === "read_page" || tool.folio_tool === "page_outline") pages += 1;
    else if (tool.folio_tool === "read_file" || (!tool.folio_tool && tool.kind === "read")) files += 1;
    else if (tool.folio_tool === "search" || tool.folio_tool === "grep" || tool.kind === "search") searches += 1;
    else lists += 1;
  }
  const chunks: string[] = [];
  if (pages > 0) chunks.push(plural(pages, "page", "pages"));
  if (files > 0) chunks.push(plural(files, "file", "files"));
  if (searches > 0) chunks.push(plural(searches, "search", "searches"));
  if (lists > 0) chunks.push(plural(lists, "list", "lists"));
  const running = tools.some((tool) => tool.status === "running" || tool.status === "pending");
  const joined = chunks.join(", ") || plural(tools.length, "item", "items");
  return running ? `Exploring ${joined}…` : `Explored ${joined}`;
}

export function groupReplyParts(parts: ReplyPart[]): GroupedReplyItem[] {
  const result: GroupedReplyItem[] = [];
  let bucket: ToolCard[] = [];

  function flush() {
    if (bucket.length === 0) return;
    const tools = bucket;
    bucket = [];
    const running = tools.some((tool) => tool.status === "running" || tool.status === "pending");
    result.push({ kind: "explored", key: `explored-${tools[0].id}`, tools, label: exploredSummary(tools), running });
  }

  parts.forEach((part, index) => {
    if (part.type === "tool" && isLegacyAskQuestionError(part.tool)) {
      return;
    }
    if (part.type === "tool" && isExplorable(part.tool)) {
      bucket.push(part.tool);
      return;
    }
    flush();
    result.push({ kind: "part", part, index });
  });
  flush();
  return result;
}
