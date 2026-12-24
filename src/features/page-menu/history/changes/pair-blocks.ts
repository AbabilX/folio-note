import type { JSONContent } from "@tiptap/react";
import { deepText } from "./block-text";

export interface BlockPair {
  before?: JSONContent;
  after?: JSONContent;
}

const LOOK_AHEAD = 20;
const ALIKE = 0.3;

function words(node: JSONContent): Set<string> {
  return new Set(deepText(node).toLowerCase().split(/\s+/).filter(Boolean));
}

function alike(before: JSONContent, after: JSONContent): boolean {
  if (before.type !== after.type) return false;
  const oldWords = words(before);
  const newWords = words(after);
  const most = Math.max(oldWords.size, newWords.size);
  if (most === 0) return true;
  const shared = [...newWords].filter((word) => oldWords.has(word)).length;
  return shared / most >= ALIKE;
}

function findPartner(before: JSONContent[], from: number, after: JSONContent): number {
  const end = Math.min(before.length, from + LOOK_AHEAD);
  for (let index = from; index < end; index++) {
    if (alike(before[index], after)) return index;
  }
  return -1;
}

export function pairBlocks(before: JSONContent[], after: JSONContent[]): BlockPair[] {
  const pairs: BlockPair[] = [];
  let added: BlockPair[] = [];
  let next = 0;
  const removeUpTo = (end: number) => {
    for (const block of before.slice(next, end)) pairs.push({ before: block });
    for (const pair of added) pairs.push(pair);
    added = [];
  };
  for (const block of after) {
    const partner = findPartner(before, next, block);
    if (partner < 0) {
      added.push({ after: block });
      continue;
    }
    removeUpTo(partner);
    pairs.push({ before: before[partner], after: block });
    next = partner + 1;
  }
  removeUpTo(before.length);
  return pairs;
}
