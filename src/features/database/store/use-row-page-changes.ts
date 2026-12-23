import { useEffect, useMemo, useRef } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabaseStore } from ".";

export function rowPagesKey(nodes: TreeNode[], databaseId: number): string {
  const pages = nodes.filter((node) => node.parent_id === databaseId);
  return JSON.stringify(pages.map(({ id, title, icon, locked }) => [id, title, icon, locked]));
}

export function useRowPageChanges(databaseId: number) {
  const nodes = useTreeStore((state) => state.nodes);
  const key = useMemo(() => rowPagesKey(nodes, databaseId), [nodes, databaseId]);
  const seen = useRef(key);

  useEffect(() => {
    if (seen.current === key) return;
    seen.current = key;
    useDatabaseStore.getState().reloadOpen();
  }, [key]);
}
