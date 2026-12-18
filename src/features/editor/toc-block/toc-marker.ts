export const TOC_MARKER = "[[toc]]";

export function isTocMarkerText(text: string): boolean {
  return text.trim().toLowerCase() === TOC_MARKER;
}

export function tocParagraph() {
  return { type: "paragraph", content: [{ type: "text", text: TOC_MARKER }] };
}
