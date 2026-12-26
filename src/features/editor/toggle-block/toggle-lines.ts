import { nextFenceState } from "../markdown/fence-lines";

const OPENING = /^ {0,3}<details(?: open)?>[ \t]*(.*)$/i;
const SUMMARY = /^\s*<summary>(.*?)<\/summary>[ \t]*(.*)$/i;
const CLOSING = /^( {0,3}(?!>).*?)<\/details>[ \t]*$/i;
const PLAIN_STYLE_TAG = /<\/?(?:b|strong|i|em|u|code|kbd|h[1-6])>/gi;

export interface ToggleOpening {
  summary: string;
  tail: string;
  lastLine: number;
}

export interface ToggleClosing {
  line: number;
  textBefore: string;
}

export function readOpening(lines: string[], index: number): ToggleOpening | null {
  const opening = OPENING.exec(lines[index]);
  if (!opening) return null;
  let lastLine = index;
  let rest = opening[1];
  while (rest.trim() === "" && lastLine + 1 < lines.length) {
    lastLine += 1;
    rest = lines[lastLine];
  }
  const found = SUMMARY.exec(rest);
  const summary = found?.[1].replace(PLAIN_STYLE_TAG, "");
  if (!found || summary === undefined || summary.includes("<")) return null;
  return { summary, tail: found[2], lastLine };
}

export function findClosing(lines: string[], from: number): ToggleClosing {
  let depth = 0;
  let openFence: string | null = null;
  for (let line = from; line < lines.length; line += 1) {
    const wasInFence = openFence !== null;
    openFence = nextFenceState(lines[line], openFence);
    if (wasInFence || openFence !== null) continue;
    const opening = readOpening(lines, line);
    if (opening) {
      depth += 1;
      line = opening.lastLine;
    }
    const closing = CLOSING.exec(opening ? opening.tail : lines[line]);
    if (!closing) continue;
    if (depth === 0) return { line, textBefore: closing[1] };
    depth -= 1;
  }
  return { line: lines.length, textBefore: "" };
}
