import type { TreeNode } from "../../../lib/types";
import { mentionCandidates } from "../page-mention/mention-pages";
import { dateLabel } from "./date-label";
import { datesForWords } from "./date-words";

export type AtMenuItem = TreeNode & { date?: string };

const PLAIN_AT_WORDS = ["today", "tomorrow"];

function dateItem(date: string, today: string, index: number): AtMenuItem {
  return {
    id: -(index + 1),
    space_id: 0,
    parent_id: null,
    kind: "page",
    title: dateLabel(date, today),
    icon: "",
    position: 0,
    attachment_id: null,
    updated_at: 0,
    favorite_at: null,
    trashed_at: null,
    locked: false,
    layout: "",
    date,
  };
}

export function atMenuItems(nodes: TreeNode[], query: string, today: string): AtMenuItem[] {
  const words = query ? [query] : PLAIN_AT_WORDS;
  const dates = words.flatMap((word) => datesForWords(word, today));
  return [...dates.map((date, index) => dateItem(date, today, index)), ...mentionCandidates(nodes, query)];
}

export function blocksAtMenu(query: string, today: string): boolean {
  if (!/\s/.test(query)) return false;
  return query !== query.trim() || datesForWords(query, today).length === 0;
}
