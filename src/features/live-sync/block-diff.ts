import type { JSONContent } from "@tiptap/react";
import { comparableBlock } from "./comparable-block";
import { matchBlocks, type BlockMatch } from "./block-match";

export interface BlockDiff {
  changed: number[];
  removedAt: number[];
}

const FULL_DIFF_LIMIT = 2000;

function blockTexts(doc: JSONContent | null): string[] {
  return (doc?.content ?? []).map(comparableBlock);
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

function middleMatches(oldMiddle: string[], newMiddle: string[], tooBig: boolean): BlockMatch[] {
  if (tooBig || oldMiddle.length === 0 || newMiddle.length === 0) return [];
  return matchBlocks(oldMiddle, newMiddle);
}

function readGaps(oldCount: number, newCount: number, matches: BlockMatch[], offset: number): BlockDiff {
  const diff: BlockDiff = { changed: [], removedAt: [] };
  const fences = [...matches, { oldIndex: oldCount, newIndex: newCount }];
  let oldFrom = 0;
  let newFrom = 0;
  for (const fence of fences) {
    for (let index = newFrom; index < fence.newIndex; index++) diff.changed.push(index + offset);
    const onlyRemoved = fence.newIndex === newFrom && fence.oldIndex > oldFrom;
    if (onlyRemoved) diff.removedAt.push(newFrom + offset);
    oldFrom = fence.oldIndex + 1;
    newFrom = fence.newIndex + 1;
  }
  return diff;
}

export function diffBlocks(oldDoc: JSONContent | null, newDoc: JSONContent | null): BlockDiff {
  const oldBlocks = blockTexts(oldDoc);
  const newBlocks = blockTexts(newDoc);
  const start = sharedStart(oldBlocks, newBlocks);
  const end = sharedEnd(oldBlocks, newBlocks, start);
  const oldMiddle = oldBlocks.slice(start, oldBlocks.length - end);
  const newMiddle = newBlocks.slice(start, newBlocks.length - end);
  const tooBig = oldBlocks.length > FULL_DIFF_LIMIT || newBlocks.length > FULL_DIFF_LIMIT;
  const matches = middleMatches(oldMiddle, newMiddle, tooBig);
  return readGaps(oldMiddle.length, newMiddle.length, matches, start);
}

export function blockMatches(oldBlocks: string[], newBlocks: string[]): BlockMatch[] {
  const start = sharedStart(oldBlocks, newBlocks);
  const end = sharedEnd(oldBlocks, newBlocks, start);
  const tooBig = oldBlocks.length > FULL_DIFF_LIMIT || newBlocks.length > FULL_DIFF_LIMIT;
  const middle = middleMatches(oldBlocks.slice(start, oldBlocks.length - end), newBlocks.slice(start, newBlocks.length - end), tooBig);
  const same = (oldIndex: number, newIndex: number, count: number) =>
    Array.from({ length: count }, (_, step) => ({ oldIndex: oldIndex + step, newIndex: newIndex + step }));
  return [
    ...same(0, 0, start),
    ...middle.map((match) => ({ oldIndex: match.oldIndex + start, newIndex: match.newIndex + start })),
    ...same(oldBlocks.length - end, newBlocks.length - end, end),
  ];
}

export function changedBlockIndexes(oldDoc: JSONContent | null, newDoc: JSONContent | null): number[] {
  return diffBlocks(oldDoc, newDoc).changed;
}
