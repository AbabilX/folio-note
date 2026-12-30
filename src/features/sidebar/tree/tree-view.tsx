import { useMemo } from "react";
import type { Space } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useDatabaseIdsStore } from "../../database/store";
import { useSharedLink } from "../../open-shared";
import { usePageTextSearch } from "../../page-search";
import { useRootDrop } from "../drag-drop/use-root-drop";
import { useEssentialsStore } from "../essentials/essentials-store";
import { FavoritesSection } from "../favorites/favorites-section";
import { visibleIds } from "../search/filter-tree";
import { useSearchStore } from "../search/search-store";
import { SpaceHeader } from "../space-header/space-header";
import { buildTree } from "./build-tree";
import { EmptySpace } from "./empty-space";
import { withoutDatabaseRows } from "./hide-database-rows";
import { visibleTreeNodes } from "./hide-pinned";
import { TreeBranch } from "./tree-branch";

export function TreeView({ space }: { space: Space | null }) {
  const nodes = useTreeStore((state) => state.nodes);
  const typed = useSearchStore((state) => state.query);
  // A link to a shared note is not a filter. The search box offers to open it.
  const query = useSharedLink(typed) ? "" : typed;
  const spaceId = useTreeStore((state) => state.spaceId);
  const pins = useEssentialsStore((state) => state.pins);
  const databaseIds = useDatabaseIdsStore((state) => state.ids);
  const textMatches = usePageTextSearch(query, spaceId, 50);
  const visible = useMemo(
    () => visibleIds(nodes, query, textMatches.map((match) => match.node_id)),
    [nodes, query, textMatches],
  );
  const tree = useMemo(() => {
    const pinnedIds = pins.map((pin) => pin.id);
    return buildTree(visible === null ? withoutDatabaseRows(visibleTreeNodes(nodes, pinnedIds), databaseIds) : nodes);
  }, [nodes, pins, visible, databaseIds]);
  const { active, rootDropProps } = useRootDrop();

  return (
    <div className={`sb-tree${active ? " sb-tree-drop" : ""}`} {...rootDropProps}>
      {visible === null && <FavoritesSection />}
      <SpaceHeader space={space} />
      {nodes.length === 0 && <EmptySpace />}
      <div role="tree" aria-label={space?.name ?? "Pages"}>
        <TreeBranch items={tree} depth={0} visible={visible} />
      </div>
      {visible?.size === 0 && <p className="sb-note">No pages match “{query.trim()}”</p>}
      <div className="sb-tree-rest" />
    </div>
  );
}
