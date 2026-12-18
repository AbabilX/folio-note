import { isBlankLine } from "../markdown/fence-lines";

const DISPLAY = /^\$\$((?:\\[\s\S]|[^\\$])+?)\$\$/;
const INLINE = /^\$(?![\s$])((?:\\[\s\S]|[^\\$])+?)\$/;
const BLOCK = /^ {0,3}\$\$((?:\\[\s\S]|[^\\$])+?)\$\$[ \t]*(?:\n|$)/;
const PARAGRAPH_BREAK = /\n[ \t]*\n/;

export interface MathSource {
  raw: string;
  latex: string;
}

export function findInlineMath(src: string): MathSource | undefined {
  const display = DISPLAY.exec(src);
  if (display && !PARAGRAPH_BREAK.test(display[1])) return { raw: display[0], latex: display[1].trim() };
  const inline = INLINE.exec(src);
  if (!inline || /\s$/.test(inline[1]) || PARAGRAPH_BREAK.test(inline[1])) return undefined;
  return { raw: inline[0], latex: inline[1] };
}

export function findBlockMath(src: string): MathSource | undefined {
  const match = BLOCK.exec(src);
  if (!match || PARAGRAPH_BREAK.test(match[1])) return undefined;
  const after = src.slice(match[0].length).split("\n")[0];
  if (match[0].endsWith("\n") && !isBlankLine(after)) return undefined;
  return { raw: match[0], latex: match[1].trim() };
}

export function inlineMathMarkdown(latex: string): string {
  const clean = latex.trim();
  return clean ? `$${clean}$` : "";
}

export function blockMathMarkdown(latex: string): string {
  const clean = latex.trim();
  return clean ? `$$\n${clean}\n$$` : "";
}
