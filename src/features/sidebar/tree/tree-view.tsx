import { useMemo } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { useRootDrop } from "../drag-drop/use-root-drop";
import { FavoritesSection } from "../favorites/favorites-section";
import { visibleIds } from "../search/filter-tree";
import { useSearchStore } from "../search/search-store";
import { buildTree } from "./build-tree";
import { EmptySpace } from "./empty-space";
import { TreeBranch } from "./tree-branch";

export function TreeView() {
  const nodes = useTreeStore((state) => state.nodes);
  const query = useSearchStore((state) => state.query);
  const tree = useMemo(() => buildTree(nodes), [nodes]);
  const visible = useMemo(() => visibleIds(nodes, query), [nodes, query]);
  const { active, rootDropProps } = useRootDrop();

  return (
    <div className={`sb-tree${active ? " sb-tree-drop" : ""}`} {...rootDropProps}>
      {visible === null && <FavoritesSection />}
      {nodes.length === 0 && <EmptySpace />}
      <TreeBranch items={tree} depth={0} visible={visible} />
      {visible?.size === 0 && <p className="sb-note">No pages match “{query.trim()}”</p>}
      <div className="sb-tree-rest" />
    </div>
  );
}
