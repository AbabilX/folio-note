import type { Node as DocNode } from "@tiptap/pm/model";

export interface OutlineHeading {
  level: number;
  text: string;
  position: number;
}

const DEEPEST_LEVEL = 3;

export function readHeadings(doc: DocNode): OutlineHeading[] {
  const headings: OutlineHeading[] = [];
  doc.descendants((node, position) => {
    if (node.type.name !== "heading") return !node.isTextblock;
    const level = Number(node.attrs.level);
    const text = node.textContent.trim();
    if (level <= DEEPEST_LEVEL && text) headings.push({ level, text, position });
    return false;
  });
  return headings;
}

export function indentStep(level: number, levels: number[]): number {
  return level - Math.min(...levels);
}

export function activeHeadingIndex(tops: number[], readingLine: number): number {
  if (tops.length === 0) return -1;
  let active = 0;
  tops.forEach((top, index) => {
    if (top <= readingLine) active = index;
  });
  return active;
}

export function sameHeadings(first: OutlineHeading[], second: OutlineHeading[]): boolean {
  if (first.length !== second.length) return false;
  return first.every((item, index) => {
    const other = second[index];
    return item.level === other.level && item.text === other.text && item.position === other.position;
  });
}
