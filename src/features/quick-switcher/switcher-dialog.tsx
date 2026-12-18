import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { CenterDialog, DialogEmpty, useListNavigation } from "../../components/center-dialog";
import { formatComboText } from "../../lib/shortcuts/format";
import { IS_MAC } from "../../lib/shortcuts/platform";
import { useTreeStore } from "../../stores/tree-store";
import { usePageTextSearch } from "../page-search";
import { bodyItems } from "./model/body-items";
import { rankMatches } from "./model/rank-matches";
import { recentItems } from "./model/recent-list";
import type { SwitcherItem } from "./model/switcher-item";
import { openNode } from "./open-node";
import { useRecentStore } from "./recent-store";
import { SwitcherSection } from "./switcher-section";
import "./quick-switcher.css";

const NO_RECENT: number[] = [];

function emptyState(query: string) {
  const searching = query.trim() !== "";
  return (
    <DialogEmpty
      icon={<HugeiconsIcon icon={Search01Icon} size={28} strokeWidth={1.4} />}
      title={searching ? "No matches" : "Nothing opened yet"}
      hint={searching ? `Nothing in this space has “${query.trim()}” in its title or text.` : "Pages and files you open will show up here."}
    />
  );
}

export function SwitcherDialog({ onClose }: { onClose: () => void }) {
  const nodes = useTreeStore((state) => state.nodes);
  const spaceId = useTreeStore((state) => state.spaceId);
  const recentIds = useRecentStore((state) => (spaceId === null ? undefined : state.bySpace[spaceId])) ?? NO_RECENT;
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const titleItems = useMemo(() => (searching ? rankMatches(nodes, query) : recentItems(nodes, recentIds)), [nodes, query, recentIds, searching]);
  const textMatches = usePageTextSearch(query, spaceId);
  const textItems = useMemo(
    () => (searching ? bodyItems(textMatches, nodes, titleItems.map((item) => item.node.id)) : []),
    [searching, textMatches, nodes, titleItems],
  );
  const items = useMemo(() => [...titleItems, ...textItems], [titleItems, textItems]);

  function choose(item: SwitcherItem, beside: boolean) {
    onClose();
    openNode(item.node, beside);
  }

  const { active, setActive, resultsRef, handleSearchKeys } = useListNavigation(items, (item, event) =>
    choose(item, event.metaKey || event.ctrlKey),
  );

  function changeQuery(value: string) {
    setQuery(value);
    setActive(0);
  }

  return (
    <CenterDialog
      open
      onClose={onClose}
      width={620}
      largeSearch
      searchPlaceholder="Search pages, folders and files…"
      onSearch={changeQuery}
      onSearchKeyDown={handleSearchKeys}
      footer={<span className="cd-footer-note">↑↓ to move · Enter to open · {formatComboText("Mod+Enter", IS_MAC)} to open beside</span>}
    >
      <div className="cd-results" ref={resultsRef}>
        {items.length === 0 && emptyState(query)}
        <SwitcherSection
          heading={searching ? "Best matches" : "Recent"}
          items={titleItems}
          firstIndex={0}
          activeIndex={active}
          onChoose={(item) => choose(item, false)}
        />
        <SwitcherSection
          heading="In pages"
          items={textItems}
          firstIndex={titleItems.length}
          activeIndex={active}
          onChoose={(item) => choose(item, false)}
        />
      </div>
    </CenterDialog>
  );
}
