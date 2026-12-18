import type { ToolCard } from "./agent-types";
import { fieldsOf } from "./steps";

export const PREVIEW_LIMIT = 4000;
const MAX_ROWS = 60;

export interface LineRow { number?: number; text: string }
export interface OutlineRow { level: number; text: string; lines: string }
export interface MatchRow { pageId?: number; title: string; line?: number; text: string }
export interface TreeRow { depth: number; text: string; nodeKind: string }

export type StepPreview =
  | { kind: "lines"; rows: LineRow[] }
  | { kind: "outline"; rows: OutlineRow[] }
  | { kind: "matches"; query: string; rows: MatchRow[] }
  | { kind: "tree"; rows: TreeRow[] };

const PREVIEW_AGENT_KINDS = ["read", "search", "fetch", "execute"];

function outputLines(output: string): string[] {
  return output.slice(0, PREVIEW_LIMIT).split("\n").filter((line) => line.trim() !== "").slice(0, MAX_ROWS);
}

function readRows(lines: string[]): LineRow[] {
  const numbered = lines.flatMap((line) => {
    const match = line.match(/^\s*(\d+)[\t→](.*)$/);
    return match ? [{ number: Number(match[1]), text: match[2] }] : [];
  });
  if (numbered.length > 0) return numbered;
  return lines.slice(2).map((text) => ({ text }));
}

function outlineRows(lines: string[]): OutlineRow[] {
  return lines.flatMap((line) => {
    const match = line.match(/^lines (\d+)-(\d+): ( *)(.*) \(\d+ blocks?\)$/);
    if (!match || match[4].startsWith("(before the first heading")) return [];
    return [{ level: match[3].length / 2 + 1, text: match[4], lines: `${match[1]}–${match[2]}` }];
  });
}

function grepRows(lines: string[]): MatchRow[] {
  return lines.flatMap((line) => {
    const match = line.match(/^(\d+) · [a-z]+ · (.*) · line (\d+): (.*)$/);
    return match ? [{ pageId: Number(match[1]), title: match[2], line: Number(match[3]), text: match[4] }] : [];
  });
}

function searchRows(lines: string[]): MatchRow[] {
  const rows: MatchRow[] = [];
  for (const line of lines) {
    const label = line.match(/^\[[a-z]+ (\d+)\] (.*) \(space \d+\)$/);
    if (label) rows.push({ pageId: Number(label[1]), title: label[2], text: "" });
    else if (rows.length > 0 && line.startsWith("    ")) rows[rows.length - 1].text = line.trim();
  }
  return rows;
}

function treeRows(lines: string[]): TreeRow[] {
  return lines.flatMap((line) => {
    const node = line.match(/^( *)- \[([a-z]+) \d+\] (.*)$/);
    if (node) return [{ depth: node[1].length / 2, text: node[3], nodeKind: node[2] }];
    const space = line.match(/^\d+ {2}(.*)$/);
    return space ? [{ depth: 0, text: space[1], nodeKind: "space" }] : [];
  });
}

function queryOf(tool: ToolCard): string {
  const query = fieldsOf(tool.input).query;
  return typeof query === "string" ? query : "";
}

function folioPreview(tool: ToolCard, lines: string[]): StepPreview | null {
  switch (tool.folio_tool) {
    case "read_page":
    case "read_file":
      return { kind: "lines", rows: readRows(lines) };
    case "page_outline":
      return { kind: "outline", rows: outlineRows(lines) };
    case "grep":
      return { kind: "matches", query: queryOf(tool), rows: grepRows(lines) };
    case "search":
      return { kind: "matches", query: queryOf(tool), rows: searchRows(lines) };
    case "list_tree":
    case "list_spaces":
    case "list_trash":
      return { kind: "tree", rows: treeRows(lines) };
    default:
      return null;
  }
}

export function stepPreview(tool: ToolCard): StepPreview | null {
  if (tool.status !== "completed" || !tool.output) return null;
  const lines = outputLines(tool.output);
  if (!tool.folio_tool) {
    return PREVIEW_AGENT_KINDS.includes(tool.kind) ? { kind: "lines", rows: lines.map((text) => ({ text })) } : null;
  }
  const preview = folioPreview(tool, lines);
  return preview && preview.rows.length > 0 ? preview : null;
}

export function highlightParts(text: string, query: string): { text: string; hit: boolean }[] {
  if (!query) return [{ text, hit: false }];
  const parts: { text: string; hit: boolean }[] = [];
  const lower = text.toLowerCase();
  const needle = query.toLowerCase();
  let from = 0;
  let at = lower.indexOf(needle);
  while (at !== -1) {
    if (at > from) parts.push({ text: text.slice(from, at), hit: false });
    parts.push({ text: text.slice(at, at + needle.length), hit: true });
    from = at + needle.length;
    at = lower.indexOf(needle, from);
  }
  if (from < text.length) parts.push({ text: text.slice(from), hit: false });
  return parts;
}
