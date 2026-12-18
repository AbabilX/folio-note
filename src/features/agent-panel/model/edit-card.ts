import type { ToolCard } from "./agent-types";
import { changedLines } from "./steps";
import type { ThreadMessage } from "./types";

const EDIT_TOOLS = new Set([
  "create_page",
  "create_file",
  "write_file",
  "update_page",
  "append_to_page",
  "edit_page",
  "edit_lines",
  "insert_lines",
  "delete_lines",
  "replace_section",
  "set_task",
  "edit_table_cell",
]);

const MAX_PREVIEW_LINES = 16;

export interface DiffPreviewLine {
  number: string;
  sign: "+" | "-" | " ";
  text: string;
}

export interface EditCardModel {
  pageId: number | null;
  title: string;
  kind: "page" | "file";
  created: boolean;
  added: number;
  removed: number;
  lines: DiffPreviewLine[];
  moreCount: number;
}

export interface EditedPageSummary {
  pageId: number;
  title: string;
  created: boolean;
  added: number;
  removed: number;
}

function fieldsOf(input: unknown): Record<string, unknown> {
  return input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
}

function spanCount(text: string): number {
  const match = text.match(/lines (\d+)-(\d+)/);
  if (!match) return 0;
  return Math.max(0, Number(match[2]) - Number(match[1]) + 1);
}

function parseNumbered(linesText: string): { lines: DiffPreviewLine[]; moreCount: number } {
  const lines: DiffPreviewLine[] = [];
  let moreCount = 0;
  for (const raw of linesText.split("\n")) {
    const more = raw.match(/^…\s*(\d+)\s+more/);
    if (more) {
      moreCount += Number(more[1]);
      continue;
    }
    const row = raw.match(/^\s*(\d+)\t(.*)$/);
    if (row) lines.push({ number: row[1], sign: "+", text: row[2] });
  }
  if (lines.length > MAX_PREVIEW_LINES) {
    moreCount += lines.length - MAX_PREVIEW_LINES;
    return { lines: lines.slice(0, MAX_PREVIEW_LINES), moreCount };
  }
  return { lines, moreCount };
}

function parseMarkdownInput(markdown: string): { added: number; lines: DiffPreviewLine[]; moreCount: number } {
  const raw = markdown.replace(/\n$/, "").split("\n");
  const shown = raw.slice(0, MAX_PREVIEW_LINES);
  return {
    added: raw.length,
    lines: shown.map((text, index) => ({ number: String(index + 1), sign: "+", text })),
    moreCount: Math.max(0, raw.length - shown.length),
  };
}

function extractIdAndTitle(
  tool: ToolCard,
  fields: Record<string, unknown>,
  titleOf: (id: number) => string | undefined,
): { pageId: number | null; title: string; kind: "page" | "file" } {
  const outputMatch = tool.output?.match(/(page|file)\s+(\d+)\s+"([^"]+)"/i);
  const inputId = typeof fields.page_id === "number" ? fields.page_id : typeof fields.node_id === "number" ? fields.node_id : null;
  const pageId = inputId ?? (outputMatch ? Number(outputMatch[2]) : null);
  const isFile = tool.folio_tool === "create_file" || tool.folio_tool === "write_file" || outputMatch?.[1]?.toLowerCase() === "file";
  const title =
    (pageId !== null ? titleOf(pageId) : undefined) ||
    outputMatch?.[3] ||
    (typeof fields.title === "string" && fields.title) ||
    (typeof fields.name === "string" && fields.name) ||
    (pageId !== null ? `#${pageId}` : tool.title);
  return { pageId, title, kind: isFile ? "file" : "page" };
}

export function editCardFor(tool: ToolCard, titleOf: (id: number) => string | undefined): EditCardModel | null {
  if (!tool.folio_tool || !EDIT_TOOLS.has(tool.folio_tool)) return null;
  if (tool.status === "failed" || tool.status === "declined") return null;
  const fields = fieldsOf(tool.input);
  const { pageId, title, kind } = extractIdAndTitle(tool, fields, titleOf);
  const created = tool.folio_tool === "create_page" || tool.folio_tool === "create_file";

  const parsed = changedLines(tool.output);
  if (parsed) {
    const [beforeSpan = "", afterSpan = ""] = parsed.summary.split(" became ");
    const removed = spanCount(beforeSpan);
    const added = spanCount(afterSpan);
    const { lines, moreCount } = parseNumbered(parsed.lines);
    return { pageId, title, kind, created, added, removed, lines, moreCount };
  }

  const markdown =
    typeof fields.markdown === "string"
      ? fields.markdown
      : typeof fields.new_markdown === "string"
        ? fields.new_markdown
        : typeof fields.content === "string"
          ? fields.content
          : "";
  if (markdown.trim()) {
    const { added, lines, moreCount } = parseMarkdownInput(markdown);
    return { pageId, title, kind, created, added, removed: 0, lines, moreCount };
  }

  return { pageId, title, kind, created, added: 0, removed: 0, lines: [], moreCount: 0 };
}

export function collectEditedPages(
  messages: ThreadMessage[],
  titleOf: (id: number) => string | undefined,
): { replyId: string; pages: EditedPageSummary[] } | null {
  const latest = [...messages].reverse().find((message) => message.role === "agent");
  if (!latest || latest.role !== "agent" || latest.running) return null;
  const byPage = new Map<number, EditedPageSummary>();
  for (const part of latest.parts) {
    if (part.type !== "tool" || part.tool.status !== "completed") continue;
    const card = editCardFor(part.tool, titleOf);
    if (!card || card.pageId === null || card.kind !== "page") continue;
    const existing = byPage.get(card.pageId);
    if (existing) {
      existing.added += card.added;
      existing.removed += card.removed;
      existing.title = card.title;
    } else {
      byPage.set(card.pageId, {
        pageId: card.pageId,
        title: card.title,
        created: card.created,
        added: card.added,
        removed: card.removed,
      });
    }
  }
  const pages = [...byPage.values()];
  return pages.length > 0 ? { replyId: latest.id, pages } : null;
}
