import { HugeiconsIcon } from "@hugeicons/react";
import { Search01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { CenterDialog, DialogEmpty, useListNavigation } from "../../components/center-dialog";
import { formatComboText } from "../../lib/shortcuts/format";
import { IS_MAC } from "../../lib/shortcuts/platform";
import type { TagCount, TreeNode } from "../../lib/types";
import { useTreeStore } from "../../stores/tree-store";
import { SharedLinkOffer, openSharedLink, useSharedLink } from "../open-shared";
import { usePageTextSearch } from "../page-search";
import { bodyItems } from "./model/body-items";
import { rankMatches } from "./model/rank-matches";
import { recentItems } from "./model/recent-list";
import type { SwitcherItem } from "./model/switcher-item";
import { openNode } from "./open-node";
import { CommandSection } from "./palette/command-section";
import type { PaletteCommand } from "./palette/palette-command";
import { usePalette } from "./palette/use-palette";
import { useRecentStore } from "./recent-store";
import { SwitcherSection } from "./switcher-section";
import { TagSection } from "./tag-section";
import { useTagSearch } from "./use-tag-search";
import "./quick-switcher.css";

const NO_RECENT: number[] = [];
const NO_NODES: TreeNode[] = [];
const NO_ITEMS: SwitcherItem[] = [];

function emptyTagState() {
  return (
    <DialogEmpty
      icon={<HugeiconsIcon icon={Search01Icon} size={28} strokeWidth={1.4} />}
      title="No tags found"
      hint="Add tags under a page title to find pages by them."
    />
  );
}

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

function noActionState() {
  return <DialogEmpty icon={<HugeiconsIcon icon={Search01Icon} size={28} strokeWidth={1.4} />} title="No matching action" hint="Actions that do not fit right now are left out." />;
}

function footerText(actions: boolean, hint: boolean, link: boolean) {
  if (link) return "Enter to open";
  if (actions) return "↑↓ to move · Enter to run";
  const moving = `↑↓ to move · Enter to open · ${formatComboText("Mod+Enter", IS_MAC)} to open beside`;
  return hint ? `${moving} · Type > for actions` : moving;
}

type Choice = TagCount | SwitcherItem | PaletteCommand | { link: string };

interface SwitcherDialogProps {
  initialQuery: string;
  tagSpaceId?: number;
  besideOnly?: boolean;
  onClose: () => void;
}

export function SwitcherDialog({ initialQuery, tagSpaceId, besideOnly = false, onClose }: SwitcherDialogProps) {
  const nodes = useTreeStore((state) => state.nodes);
  const spaceId = useTreeStore((state) => state.spaceId);
  const recentIds = useRecentStore((state) => (spaceId === null ? undefined : state.bySpace[spaceId])) ?? NO_RECENT;
  const [query, setQuery] = useState(initialQuery);
  const palette = usePalette(query, !besideOnly);
  // A page window has no shared note dialog, so it does not offer to open one.
  const sharedLink = useSharedLink(besideOnly ? "" : query);
  const searching = !palette.active && !sharedLink && query.trim() !== "";
  const searchedSpaceId = tagSpaceId ?? spaceId;
  const searchedNodes = useTreeStore((state) => (searchedSpaceId === state.spaceId ? state.nodes : (state.nodesBySpace[searchedSpaceId ?? -1] ?? NO_NODES)));
  const tagSearch = useTagSearch(query, searchedSpaceId, searchedNodes);
  const nameItems = useMemo(() => (palette.active || sharedLink ? NO_ITEMS : searching ? rankMatches(nodes, query) : recentItems(nodes, recentIds)), [nodes, query, recentIds, searching, palette.active, sharedLink]);
  const titleItems = tagSearch.active ? tagSearch.pages : nameItems;
  const textMatches = usePageTextSearch(tagSearch.active || palette.active || sharedLink ? "" : query, spaceId);
  const textItems = useMemo(
    () => (searching && !tagSearch.active ? bodyItems(textMatches, nodes, titleItems.map((item) => item.node.id)) : []),
    [searching, tagSearch.active, textMatches, nodes, titleItems],
  );
  const items: Choice[] = useMemo(
    () => (sharedLink ? [{ link: sharedLink }] : [...palette.commands, ...tagSearch.tags, ...titleItems, ...textItems]),
    [sharedLink, palette.commands, tagSearch.tags, titleItems, textItems],
  );

  function chooseTag(item: TagCount) {
    changeQuery(`#${item.tag}`);
    resultsRef.current?.closest(".cd-panel")?.querySelector("input")?.focus();
  }

  function runCommand(command: PaletteCommand) {
    onClose();
    window.setTimeout(command.run);
  }

  // Like an action: the switcher is gone before the shared note dialog opens.
  function openShared(address: string) {
    onClose();
    window.setTimeout(() => openSharedLink(address));
  }

  function choose(item: Choice, beside: boolean) {
    if ("link" in item) return openShared(item.link);
    if ("run" in item) return runCommand(item);
    if ("tag" in item) return chooseTag(item);
    onClose();
    openNode(item.node, beside || besideOnly || item.node.space_id !== spaceId);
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
      searchValue={query}
      searchPlaceholder="Search pages, folders and files…"
      onSearch={changeQuery}
      onSearchKeyDown={handleSearchKeys}
      footer={<span className="cd-footer-note">{footerText(palette.active, query === "" && !besideOnly, sharedLink !== null)}</span>}
    >
      <div className="cd-results" ref={resultsRef}>
        {items.length === 0 && !tagSearch.loading && (palette.active ? noActionState() : tagSearch.asked ? emptyTagState() : emptyState(query))}
        {sharedLink && <SharedLinkOffer address={sharedLink} selected onOpen={() => openShared(sharedLink)} />}
        <CommandSection commands={palette.commands} activeIndex={active} onChoose={runCommand} />
        <TagSection tags={tagSearch.tags} activeIndex={active} onChoose={chooseTag} />
        <SwitcherSection
          heading={tagSearch.chosen !== null ? `Tagged #${tagSearch.chosen}` : searching ? "Best matches" : "Recent"}
          items={titleItems}
          firstIndex={tagSearch.tags.length}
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
