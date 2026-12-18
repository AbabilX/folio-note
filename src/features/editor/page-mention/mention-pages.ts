import type { TreeNode } from "../../../lib/types";
import { rankMatches } from "../../quick-switcher/model/rank-matches";

const DEFAULT_LIMIT = 8;

export function mentionCandidates(nodes: TreeNode[], query: string, limit = DEFAULT_LIMIT): TreeNode[] {
  const pages = nodes.filter((node) => node.kind === "page" && node.trashed_at === null);
  if (!query.trim()) return [...pages].sort((a, b) => b.updated_at - a.updated_at).slice(0, limit);
  return rankMatches(pages, query, limit).map((item) => item.node);
}
