import type { TreeNode } from "../../../lib/types";
import { nodePath } from "./node-path";
import type { SwitcherItem } from "./switcher-item";

export const NO_MATCH = 99;

function hasLettersInOrder(title: string, wanted: string): boolean {
  let position = 0;
  for (const letter of title) {
    if (letter === wanted[position]) position += 1;
    if (position === wanted.length) return true;
  }
  return false;
}

function startsAWord(title: string, wanted: string): boolean {
  return title.split(/[\s\-_./]+/).some((word) => word.startsWith(wanted));
}

export function matchTier(title: string, wanted: string): number {
  if (title.startsWith(wanted)) return 0;
  if (startsAWord(title, wanted)) return 1;
  if (title.includes(wanted)) return 2;
  return hasLettersInOrder(title, wanted) ? 3 : NO_MATCH;
}

const WORD_LETTER = /[\p{L}\p{M}\p{N}\u200c\u200d]/u;
const HAS_NUMBER = /\p{N}/u;

function hasWholeWords(title: string, wanted: string): boolean {
  for (let at = title.indexOf(wanted); at !== -1; at = title.indexOf(wanted, at + 1)) {
    const before = title.charAt(at - 1);
    const after = title.charAt(at + wanted.length);
    if (!WORD_LETTER.test(before) && !WORD_LETTER.test(after)) return true;
  }
  return false;
}

export function rankMatches(nodes: TreeNode[], query: string, limit = 30): SwitcherItem[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return [];
  const numberFirst = HAS_NUMBER.test(wanted) ? 1 : 0;
  return nodes
    .filter((node) => node.trashed_at === null)
    .map((node) => {
      const title = (node.title || "Untitled").toLowerCase();
      return { node, tier: matchTier(title, wanted), longer: hasWholeWords(title, wanted) ? 0 : 1 };
    })
    .filter((entry) => entry.tier < NO_MATCH)
    .sort((a, b) => numberFirst * (a.longer - b.longer) || a.tier - b.tier || a.longer - b.longer || b.node.updated_at - a.node.updated_at || a.node.title.localeCompare(b.node.title))
    .slice(0, limit)
    .map(({ node }) => ({ node, path: nodePath(nodes, node) }));
}
