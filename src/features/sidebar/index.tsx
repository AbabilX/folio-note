import { useEffect, useRef, useState } from "react";
import { useShortcutLabel } from "../../lib/shortcuts/use-shortcut-label";
import { useLayoutStore } from "../../stores/layout-store";
import { useSpacesStore } from "../../stores/spaces-store";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { Essentials } from "./essentials";
import { useNewItemShortcuts } from "../new-item";
import { SpaceHeader } from "./space-header/space-header";
import { SpaceSwitcher } from "./space-switcher/space-switcher";
import { SearchBox } from "./search/search-box";
import { useSearchStore } from "./search/search-store";
import { useSpaceSwipe } from "./swipe/use-space-swipe";
import { TreeView } from "./tree/tree-view";
import { SidebarContextMenu } from "./sidebar-menu/sidebar-context-menu";
import type { MenuPoint } from "./row-menu/popup-menu";
import { Icon } from "./icons";
import "./sidebar.css";
import "./sidebar-rows.css";
import "./sidebar-menu.css";
import "./sidebar-bar.css";

export function Sidebar() {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const loadTree = useTreeStore((state) => state.load);
  const clearSearch = useSearchStore((state) => state.clear);
  const leftOpen = useLayoutStore((state) => state.leftOpen);
  const toggleLayout = useLayoutStore((state) => state.toggle);
  const sidebarKeys = useShortcutLabel("toggle-sidebar");
  const sidebarRef = useRef<HTMLElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  useSpaceSwipe(sidebarRef, slideRef);
  useNewItemShortcuts();

  useEffect(() => {
    if (activeSpaceId === null) return;
    clearSearch();
    loadTree(activeSpaceId).catch((error) => useToastStore.getState().show(String(error)));
  }, [activeSpaceId, loadTree, clearSearch]);

  useEffect(() => {
    if (activeSpaceId === null || spaces.length < 2) return;
    const index = spaces.findIndex((space) => space.id === activeSpaceId);
    if (index === -1) return;
    const prefetch = useTreeStore.getState().prefetch;
    const prev = spaces[index - 1];
    const next = spaces[index + 1];
    if (prev) void prefetch(prev.id);
    if (next) void prefetch(next.id);
  }, [spaces, activeSpaceId]);

  const activeSpace = spaces.find((space) => space.id === activeSpaceId) ?? null;

  return (
    <aside
      className="sb"
      ref={sidebarRef}
      onContextMenu={(event) => {
        if (event.defaultPrevented || (event.target as HTMLElement).closest("input, textarea")) return;
        event.preventDefault();
        setMenuAt({ x: event.clientX, y: event.clientY });
      }}
    >
      <div className="sb-drag" data-tauri-drag-region>
        <button className="sb-icon-button sb-pin" title={withHint(leftOpen ? "Hide sidebar" : "Keep sidebar open", sidebarKeys)} onClick={() => toggleLayout("left")}>
          <Icon name="sidebar" size={17} />
        </button>
      </div>
      <SearchBox />
      <Essentials />
      <div className="sb-slide" ref={slideRef}>
        <SpaceHeader space={activeSpace} />
        <TreeView />
      </div>
      <SpaceSwitcher />
      {menuAt && <SidebarContextMenu at={menuAt} onClose={() => setMenuAt(null)} />}
    </aside>
  );
}

function withHint(text: string, hint?: string) {
  return hint ? `${text} (${hint})` : text;
}
