interface ContentNode {
  type?: string;
  text?: string;
  content?: ContentNode[];
}

function inlineText(node: ContentNode): string {
  if (typeof node.text === "string") return node.text;
  return (node.content ?? []).map(inlineText).join("");
}

function blockLines(node: ContentNode): string[] {
  const children = node.content ?? [];
  const holdsText = children.some((child) => child.type === "text");
  if (holdsText) return [inlineText(node)];
  return children.flatMap(blockLines);
}

export function pageText(content: string): string {
  try {
    const doc = JSON.parse(content) as ContentNode;
    return blockLines(doc).join("\n");
  } catch {
    return "";
  }
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function countCharacters(text: string): number {
  return [...graphemes.segment(text.replace(/\n/g, ""))].length;
}

function plural(count: number, word: string): string {
  return `${count.toLocaleString("en-US")} ${word}${count === 1 ? "" : "s"}`;
}

export function statsLabel(words: number, characters: number): string {
  return `${plural(words, "word")}, ${plural(characters, "character")}`;
}
