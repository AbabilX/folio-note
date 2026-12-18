import { isBlankLine, linesOutsideFences } from "../markdown/fence-lines";

const OPENING_LINE = /^ {0,3}<details><summary>([^<\n]*)<\/summary>[ \t]*$/;
const CLOSING_LINE = /^ {0,3}<\/details>[ \t]*$/;

export interface ToggleSource {
  raw: string;
  summary: string;
  inner: string;
}

export function encodeSummary(text: string): string {
  return text.replace(/\n/g, " ").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function decodeSummary(text: string): string {
  const entities: Record<string, string> = { "&lt;": "<", "&gt;": ">", "&quot;": '"', "&#39;": "'", "&amp;": "&" };
  return text.replace(/&(?:lt|gt|quot|#39|amp);/g, (entity) => entities[entity]);
}

function opensToggle(lines: string[], index: number): boolean {
  return OPENING_LINE.test(lines[index]) && isBlankLine(lines[index + 1]);
}

function closesToggle(lines: string[], index: number): boolean {
  return CLOSING_LINE.test(lines[index]) && isBlankLine(lines[index + 1]);
}

function closingIndex(lines: string[]): number {
  let depth = 0;
  for (const index of linesOutsideFences(lines, 1)) {
    if (opensToggle(lines, index)) depth += 1;
    else if (closesToggle(lines, index)) {
      if (depth === 0) return index;
      depth -= 1;
    }
  }
  return lines.length;
}

export function findToggle(src: string): ToggleSource | undefined {
  const lines = src.split("\n");
  if (!opensToggle(lines, 0)) return undefined;
  const summary = decodeSummary(OPENING_LINE.exec(lines[0])![1]);
  const close = closingIndex(lines);
  const inner = lines.slice(1, close).join("\n");
  const used = lines.slice(0, close + 1).join("\n");
  const raw = close < lines.length - 1 ? `${used}\n` : used;
  return { raw, summary, inner };
}

export function toggleMarkdown(summary: string, body: string): string {
  return `<details><summary>${encodeSummary(summary)}</summary>\n\n${body}\n\n</details>`;
}
