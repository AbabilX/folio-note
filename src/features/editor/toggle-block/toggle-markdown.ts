import { findClosing, readOpening } from "./toggle-lines";

const STARTS_A_TOGGLE = /^ {0,3}<details/i;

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

export function findToggle(src: string): ToggleSource | undefined {
  if (!STARTS_A_TOGGLE.test(src)) return undefined;
  const lines = src.split("\n");
  const opening = readOpening(lines, 0);
  if (!opening) return undefined;
  const { tail, lastLine } = opening;
  const indent = new RegExp(`^ {0,${lines[0].search(/\S/)}}`);
  const below = lines.slice(lastLine + 1).map((line) => line.replace(indent, ""));
  const body = tail ? [tail, ...below] : below;
  const closing = findClosing(body, 0);
  const inner = [...body.slice(0, closing.line), ...(closing.textBefore.trim() ? [closing.textBefore] : [])].join("\n");
  const close = closing.line + lastLine + (tail ? 0 : 1);
  const used = lines.slice(0, close + 1).join("\n");
  const raw = close < lines.length - 1 ? `${used}\n` : used;
  return { raw, summary: decodeSummary(opening.summary), inner };
}

export function toggleMarkdown(summary: string, body: string): string {
  return `<details><summary>${encodeSummary(summary)}</summary>\n\n${body}\n\n</details>`;
}
