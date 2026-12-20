import type { TreeNode } from "../../../lib/types";

export type WikiPart = { kind: "text"; text: string } | { kind: "page"; page: TreeNode };

const CLOSED_LINK = /\[\[([^[\]\n]+)\]\]/g;
const OPEN_LINK_AT_END = /\[\[([^[\]\n]+)\]$/;

export function findPageByTitle(nodes: TreeNode[], title: string): TreeNode | null {
  const wanted = title.trim().toLowerCase();
  if (!wanted) return null;
  const matches = nodes.filter(
    (node) => node.kind === "page" && node.trashed_at === null && node.title.trim().toLowerCase() === wanted,
  );
  return matches.sort((a, b) => b.updated_at - a.updated_at)[0] ?? null;
}

export function splitWikiLinks(text: string, nodes: TreeNode[]): WikiPart[] {
  const parts: WikiPart[] = [];
  let plain = "";
  let cursor = 0;
  for (const match of text.matchAll(CLOSED_LINK)) {
    const page = findPageByTitle(nodes, match[1]);
    if (!page) continue;
    plain += text.slice(cursor, match.index);
    if (plain) parts.push({ kind: "text", text: plain });
    parts.push({ kind: "page", page });
    plain = "";
    cursor = match.index + match[0].length;
  }
  plain += text.slice(cursor);
  if (plain) parts.push({ kind: "text", text: plain });
  return parts;
}

export function trailingWikiTitle(textBefore: string): { start: number; title: string } | null {
  const match = OPEN_LINK_AT_END.exec(textBefore);
  return match ? { start: match.index, title: match[1] } : null;
}
