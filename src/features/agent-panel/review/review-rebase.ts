import type { JSONContent } from "@tiptap/react";
import { blockKey, blocksOf, matchKeys, type BlockHunk } from "./review-diff";

export type HunkStatus =
  | { state: "pending"; currentFrom: number; currentTo: number }
  | { state: "reverted" }
  | { state: "conflict" };

function sameBlocks(left: JSONContent[], right: JSONContent[]): boolean {
  return left.length === right.length && left.every((block, index) => blockKey(block) === blockKey(right[index]));
}

function anchorRange(hunk: BlockHunk, afterCount: number, currentCount: number, pairs: Map<number, number>) {
  const left = hunk.newFrom === 0 ? -1 : pairs.get(hunk.newFrom - 1);
  const right = hunk.newTo === afterCount ? currentCount : pairs.get(hunk.newTo);
  if (left === undefined || right === undefined || right <= left) return null;
  return { from: left + 1, to: right };
}

function statusWith(hunk: BlockHunk, before: JSONContent, after: JSONContent, current: JSONContent, pairs: Map<number, number>): HunkStatus {
  const range = anchorRange(hunk, blocksOf(after).length, blocksOf(current).length, pairs);
  if (!range) return { state: "conflict" };
  const between = blocksOf(current).slice(range.from, range.to);
  if (sameBlocks(between, blocksOf(after).slice(hunk.newFrom, hunk.newTo))) {
    return { state: "pending", currentFrom: range.from, currentTo: range.to };
  }
  if (sameBlocks(between, blocksOf(before).slice(hunk.oldFrom, hunk.oldTo))) return { state: "reverted" };
  return { state: "conflict" };
}

function pairsOf(after: JSONContent, current: JSONContent): Map<number, number> {
  return matchKeys(blocksOf(after).map(blockKey), blocksOf(current).map(blockKey));
}

export function hunkStatus(hunk: BlockHunk, before: JSONContent, after: JSONContent, current: JSONContent): HunkStatus {
  return statusWith(hunk, before, after, current, pairsOf(after, current));
}

export function revertOnCurrent(
  before: JSONContent,
  after: JSONContent,
  current: JSONContent,
  hunks: BlockHunk[],
): JSONContent | null {
  const pairs = pairsOf(after, current);
  const edits: { from: number; to: number; blocks: JSONContent[] }[] = [];
  for (const hunk of hunks) {
    const status = statusWith(hunk, before, after, current, pairs);
    if (status.state === "conflict") return null;
    if (status.state === "reverted") continue;
    edits.push({ from: status.currentFrom, to: status.currentTo, blocks: blocksOf(before).slice(hunk.oldFrom, hunk.oldTo) });
  }
  const content = [...blocksOf(current)];
  for (const edit of edits.sort((left, right) => right.from - left.from)) {
    content.splice(edit.from, edit.to - edit.from, ...edit.blocks);
  }
  return { ...current, content };
}
