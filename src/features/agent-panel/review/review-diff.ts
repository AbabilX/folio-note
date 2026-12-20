import type { JSONContent } from "@tiptap/react";
import { matchBlocks } from "../../live-sync/block-match";

export interface BlockHunk {
  oldFrom: number;
  oldTo: number;
  newFrom: number;
  newTo: number;
}

const FULL_MATCH_LIMIT = 2000;

export function parseDoc(content: string): JSONContent {
  try {
    const value = JSON.parse(content);
    if (value && typeof value === "object" && Array.isArray(value.content)) return value as JSONContent;
  } catch {
    return { type: "doc", content: [] };
  }
  return { type: "doc", content: [] };
}

function isLayoutNoise(key: string, value: unknown): boolean {
  return key === "colwidth" || (key === "background" && !value);
}

function sortedValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortedValue);
  if (!value || typeof value !== "object") return value;
  const result: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    const inner = (value as Record<string, unknown>)[key];
    if (!isLayoutNoise(key, inner)) result[key] = sortedValue(inner);
  }
  return result;
}

export function blockKey(block: JSONContent): string {
  return JSON.stringify(sortedValue(block));
}

export function blocksOf(doc: JSONContent): JSONContent[] {
  return doc.content ?? [];
}

export function blockText(block: JSONContent): string {
  if (typeof block.text === "string") return block.text;
  const children = block.content ?? [];
  const inline = children.every((child) => typeof child.text === "string" || child.type === "hardBreak");
  return children.map(blockText).join(inline ? "" : "\n");
}

export function matchKeys(oldKeys: string[], newKeys: string[]): Map<number, number> {
  const pairs = new Map<number, number>();
  let start = 0;
  while (start < oldKeys.length && start < newKeys.length && oldKeys[start] === newKeys[start]) {
    pairs.set(start, start);
    start++;
  }
  let end = 0;
  while (
    end < oldKeys.length - start &&
    end < newKeys.length - start &&
    oldKeys[oldKeys.length - 1 - end] === newKeys[newKeys.length - 1 - end]
  ) {
    pairs.set(oldKeys.length - 1 - end, newKeys.length - 1 - end);
    end++;
  }
  const oldMiddle = oldKeys.slice(start, oldKeys.length - end);
  const newMiddle = newKeys.slice(start, newKeys.length - end);
  const tooBig = oldMiddle.length > FULL_MATCH_LIMIT || newMiddle.length > FULL_MATCH_LIMIT;
  if (!tooBig && oldMiddle.length > 0 && newMiddle.length > 0) {
    for (const match of matchBlocks(oldMiddle, newMiddle)) pairs.set(match.oldIndex + start, match.newIndex + start);
  }
  return pairs;
}

export function blockHunks(oldDoc: JSONContent, newDoc: JSONContent): BlockHunk[] {
  const oldCount = blocksOf(oldDoc).length;
  const newCount = blocksOf(newDoc).length;
  const pairs = matchKeys(blocksOf(oldDoc).map(blockKey), blocksOf(newDoc).map(blockKey));
  const fences = [...pairs.entries()].sort((left, right) => left[0] - right[0]);
  fences.push([oldCount, newCount]);
  const hunks: BlockHunk[] = [];
  let oldFrom = 0;
  let newFrom = 0;
  for (const [oldIndex, newIndex] of fences) {
    if (oldIndex > oldFrom || newIndex > newFrom) hunks.push({ oldFrom, oldTo: oldIndex, newFrom, newTo: newIndex });
    oldFrom = oldIndex + 1;
    newFrom = newIndex + 1;
  }
  return hunks;
}

export function revertHunks(oldDoc: JSONContent, newDoc: JSONContent, hunks: BlockHunk[]): JSONContent {
  const content = [...blocksOf(newDoc)];
  const ordered = [...hunks].sort((left, right) => right.newFrom - left.newFrom);
  for (const hunk of ordered) {
    content.splice(hunk.newFrom, hunk.newTo - hunk.newFrom, ...blocksOf(oldDoc).slice(hunk.oldFrom, hunk.oldTo));
  }
  return { ...newDoc, content };
}

function lineCount(blocks: JSONContent[]): number {
  return blocks.reduce((total, block) => total + blockText(block).split("\n").length, 0);
}

export function hunkLineCounts(oldDoc: JSONContent, newDoc: JSONContent, hunk: BlockHunk) {
  return {
    added: lineCount(blocksOf(newDoc).slice(hunk.newFrom, hunk.newTo)),
    removed: lineCount(blocksOf(oldDoc).slice(hunk.oldFrom, hunk.oldTo)),
  };
}
