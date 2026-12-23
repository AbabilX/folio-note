import { useEffect, useMemo, useState } from "react";
import { notes } from "../../lib/api-notes";
import type { TagCount, TreeNode } from "../../lib/types";
import { useLiveSyncStore } from "../live-sync";
import { nodePath } from "./model/node-path";
import type { SwitcherItem } from "./model/switcher-item";
import { keepWhenSame } from "./model/keep-when-same";
import { readTagQuery, tagView } from "./model/tag-query";

const NO_PAGES: TreeNode[] = [];
const NO_TAGS: TagCount[] = [];

export function useTagSearch(query: string, spaceId: number | null, nodes: TreeNode[]) {
  const wanted = readTagQuery(query);
  const asked = wanted !== null;
  const tick = useLiveSyncStore((state) => (asked ? state.tick : 0));
  const [all, setAll] = useState<TagCount[] | null>(null);
  const [found, setFound] = useState<{ tag: string; pages: TreeNode[] } | null>(null);
  const view = useMemo(() => (wanted !== null && all ? tagView(all, wanted) : null), [all, wanted]);
  const chosen = view?.chosen ?? null;

  useEffect(() => {
    if (!asked || spaceId === null) return;
    let stale = false;
    notes
      .listTags(spaceId)
      .then((tags) => !stale && setAll((before) => keepWhenSame(before, tags)))
      .catch(() => !stale && setAll([]));
    return () => {
      stale = true;
    };
  }, [asked, spaceId, tick]);

  useEffect(() => {
    if (chosen === null || spaceId === null) return;
    let stale = false;
    notes
      .findPages(chosen, null, spaceId)
      .then((pages) => !stale && setFound((before) => keepWhenSame(before, { tag: chosen, pages })))
      .catch(() => !stale && setFound({ tag: chosen, pages: [] }));
    return () => {
      stale = true;
    };
  }, [chosen, spaceId, tick]);

  const current = chosen !== null && found?.tag === chosen ? found.pages : NO_PAGES;
  const pages: SwitcherItem[] = useMemo(() => current.map((node) => ({ node, path: nodePath(nodes, node) })), [current, nodes]);
  const unmatched = view !== null && view.chosen === null && view.tags.length === 0;
  const active = asked && !unmatched;
  const loading = active && (!view || (chosen !== null && found?.tag !== chosen));
  return { asked, active, chosen, loading, tags: view?.tags ?? NO_TAGS, pages };
}
