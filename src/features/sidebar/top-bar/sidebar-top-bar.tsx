import { IS_MAC } from "../../../lib/shortcuts/platform";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { useLayoutStore } from "../../../stores/layout-store";
import { canGoBack, canGoForward, useNavHistoryStore, type NavEntry } from "../../../stores/nav-history-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useTreeStore } from "../../../stores/tree-store";
import { Icon } from "../icons";
import { useSearchStore } from "../search/search-store";
import { useIsFullscreen } from "./use-is-fullscreen";

function withHint(text: string, hint?: string): string {
  return hint ? `${text} (${hint})` : text;
}

function isPageAvailable(entry: NavEntry): boolean {
  const { spaceId, nodes, nodesBySpace } = useTreeStore.getState();
  const spaceExists = useSpacesStore.getState().spaces.some((space) => space.id === entry.spaceId);
  if (!spaceExists) return false;
  const list = entry.spaceId === spaceId ? nodes : nodesBySpace[entry.spaceId];
  // If another space hasn't been loaded into cache yet, allow navigating to it.
  if (!list) return true;
  return list.some((node) => node.id === entry.pageId && node.kind === "page" && node.trashed_at === null);
}

async function navigateToEntry(entry: NavEntry): Promise<void> {
  const spaces = useSpacesStore.getState();
  const tree = useTreeStore.getState();
  if (spaces.activeSpaceId !== entry.spaceId) {
    const hadCache = tree.applyCached(entry.spaceId);
    spaces.switchTo(entry.spaceId);
    if (!hadCache) await useTreeStore.getState().load(entry.spaceId);
  }
  const latestNodes = useTreeStore.getState().nodes;
  const stillExists = latestNodes.some((node) => node.id === entry.pageId && node.kind === "page" && node.trashed_at === null);
  if (stillExists) useTreeStore.getState().select(entry.pageId);
}

export function SidebarTopBar() {
  const leftOpen = useLayoutStore((state) => state.leftOpen);
  const toggleLayout = useLayoutStore((state) => state.toggle);
  const searchOpen = useSearchStore((state) => state.open);
  const toggleSearch = useSearchStore((state) => state.toggleSearch);
  const sidebarKeys = useShortcutLabel("toggle-sidebar");
  const switcherKeys = useShortcutLabel("quick-switcher");

  const hasBack = useNavHistoryStore(canGoBack);
  const hasForward = useNavHistoryStore(canGoForward);
  const isFullscreen = useIsFullscreen();
  const showMacInset = IS_MAC && !isFullscreen;

  function handleBack() {
    if (!hasBack) return;
    const target = useNavHistoryStore.getState().goBack(isPageAvailable);
    if (target) void navigateToEntry(target);
  }

  function handleForward() {
    if (!hasForward) return;
    const target = useNavHistoryStore.getState().goForward(isPageAvailable);
    if (target) void navigateToEntry(target);
  }

  return (
    <div className={`sb-drag${showMacInset ? " sb-drag-mac" : ""}`} data-tauri-drag-region>
      <div className="sb-drag-group">
        <button
          type="button"
          className="sb-icon-button sb-pin"
          aria-label={leftOpen ? "Hide sidebar" : "Keep sidebar open"}
          title={withHint(leftOpen ? "Hide sidebar" : "Keep sidebar open", sidebarKeys)}
          onClick={() => toggleLayout("left")}
        >
          <Icon name="sidebar" size={16} />
        </button>
        <button
          type="button"
          className={`sb-icon-button${searchOpen ? " sb-icon-button-active" : ""}`}
          aria-label="Filter pages"
          aria-pressed={searchOpen}
          title={withHint("Filter pages", switcherKeys)}
          onClick={toggleSearch}
        >
          <Icon name="search" size={16} />
        </button>
      </div>
      <div className="sb-drag-spacer" data-tauri-drag-region />
      <div className="sb-drag-group">
        <button
          type="button"
          className={`sb-icon-button${hasBack ? "" : " sb-icon-button-disabled"}`}
          aria-label="Back"
          aria-disabled={!hasBack}
          title="Back"
          onClick={handleBack}
        >
          <Icon name="arrowLeft" size={16} />
        </button>
        <button
          type="button"
          className={`sb-icon-button${hasForward ? "" : " sb-icon-button-disabled"}`}
          aria-label="Forward"
          aria-disabled={!hasForward}
          title="Forward"
          onClick={handleForward}
        >
          <Icon name="arrowRight" size={16} />
        </button>
      </div>
    </div>
  );
}
