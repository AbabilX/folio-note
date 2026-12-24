import type { JSONContent } from "@tiptap/react";
import { diffWords, type DiffPart } from "../../../editor/inline-edit/model/word-diff";
import { blockMatches } from "../../../live-sync/block-diff";
import { comparableBlock } from "../../../live-sync/comparable-block";
import { blockText, isTextBlock } from "./block-text";
import { pairBlocks, type BlockPair } from "./pair-blocks";

export interface ChangeMark {
  path: number[];
  kind: "added" | "removed" | "changed" | "replaced";
  words?: DiffPart[];
}

export interface VersionDiff {
  doc: JSONContent;
  marks: ChangeMark[];
}

const MERGEABLE = new Set(["bulletList", "orderedList", "taskList", "listItem", "taskItem", "blockquote", "callout"]);

interface Merged {
  nodes: JSONContent[];
  marks: ChangeMark[];
}

function add(merged: Merged, node: JSONContent, path: number[], kind: ChangeMark["kind"], words?: DiffPart[]) {
  merged.marks.push({ path: [...path, merged.nodes.length], kind, words });
  merged.nodes.push(node);
}

function addPair(merged: Merged, { before, after }: BlockPair, path: number[]) {
  if (!before) return add(merged, after!, path, "added");
  if (!after) return add(merged, before, path, "removed");
  if (isTextBlock(after)) return add(merged, after, path, "changed", diffWords(blockText(before), blockText(after)));
  if (MERGEABLE.has(after.type ?? "")) {
    const inner = mergeBlocks(before.content ?? [], after.content ?? [], [...path, merged.nodes.length]);
    merged.marks.push(...inner.marks);
    merged.nodes.push({ ...after, content: inner.nodes });
    return;
  }
  add(merged, before, path, "replaced");
  add(merged, after, path, "changed");
}

function mergeBlocks(before: JSONContent[], after: JSONContent[], path: number[]): Merged {
  const merged: Merged = { nodes: [], marks: [] };
  const oldKeys = before.map(comparableBlock);
  const newKeys = after.map(comparableBlock);
  let oldFrom = 0;
  let newFrom = 0;
  for (const fence of [...blockMatches(oldKeys, newKeys), { oldIndex: before.length, newIndex: after.length }]) {
    const pairs = pairBlocks(before.slice(oldFrom, fence.oldIndex), after.slice(newFrom, fence.newIndex));
    for (const pair of pairs) addPair(merged, pair, path);
    if (fence.newIndex < after.length) merged.nodes.push(after[fence.newIndex]);
    oldFrom = fence.oldIndex + 1;
    newFrom = fence.newIndex + 1;
  }
  return merged;
}

export function versionDiff(before: JSONContent | null, after: JSONContent | null): VersionDiff {
  const { nodes, marks } = mergeBlocks(before?.content ?? [], after?.content ?? [], []);
  return { doc: { type: "doc", content: nodes }, marks };
}

export function countChanges(marks: ChangeMark[]) {
  const count = (kind: ChangeMark["kind"]) => marks.filter((mark) => mark.kind === kind).length;
  return { added: count("added"), removed: count("removed"), changed: count("changed") };
}
