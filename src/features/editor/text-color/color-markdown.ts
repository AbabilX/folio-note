import { isColorName } from "./color-names";

export type ColorTag = "span" | "mark";

export interface ColoredSource {
  raw: string;
  color: string;
  text: string;
}

const OPENING: Record<ColorTag, RegExp> = {
  span: /^<span data-color="([a-z]+)">/,
  mark: /^<mark data-color="([a-z]+)">/,
};

function closingIndex(src: string, tag: ColorTag, from: number): number {
  const delimiters = new RegExp(`\\\\[\\s\\S]|\`+|</${tag}>`, "g");
  delimiters.lastIndex = from;
  for (let match = delimiters.exec(src); match; match = delimiters.exec(src)) {
    if (match[0].startsWith("`")) {
      const codeSpan = /^(`+)([^`]|[^`][\s\S]*?[^`])\1(?!`)/.exec(src.slice(match.index));
      if (codeSpan) delimiters.lastIndex = match.index + codeSpan[0].length;
    } else if (!match[0].startsWith("\\")) {
      return match.index;
    }
  }
  return -1;
}

export function findColored(src: string, tag: ColorTag): ColoredSource | undefined {
  const opening = OPENING[tag].exec(src);
  if (!opening || !isColorName(opening[1])) return undefined;
  const close = closingIndex(src, tag, opening[0].length);
  if (close <= opening[0].length) return undefined;
  const raw = src.slice(0, close + tag.length + 3);
  return { raw, color: opening[1], text: src.slice(opening[0].length, close) };
}

export function colorOpening(tag: ColorTag, color: string): string {
  return `<${tag} data-color="${color}">`;
}
