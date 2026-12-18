import type { JSONContent } from "@tiptap/react";

function blockTexts(doc: JSONContent | null): string[] {
  return (doc?.content ?? []).map((block) => JSON.stringify(block));
}

function sharedStart(oldBlocks: string[], newBlocks: string[]): number {
  let count = 0;
  while (count < oldBlocks.length && count < newBlocks.length && oldBlocks[count] === newBlocks[count]) count++;
  return count;
}

function sharedEnd(oldBlocks: string[], newBlocks: string[], skipped: number): number {
  let count = 0;
  while (
    count < oldBlocks.length - skipped &&
    count < newBlocks.length - skipped &&
    oldBlocks[oldBlocks.length - 1 - count] === newBlocks[newBlocks.length - 1 - count]
  ) {
    count++;
  }
  return count;
}

export function changedBlockIndexes(oldDoc: JSONContent | null, newDoc: JSONContent | null): number[] {
  const oldBlocks = blockTexts(oldDoc);
  const newBlocks = blockTexts(newDoc);
  const start = sharedStart(oldBlocks, newBlocks);
  const end = newBlocks.length - sharedEnd(oldBlocks, newBlocks, start);
  const changed: number[] = [];
  for (let index = start; index < end; index++) changed.push(index);
  return changed;
}
