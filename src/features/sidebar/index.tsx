import { useEffect, useRef, useState } from "react";
import { useNavHistoryStore } from "../../stores/nav-history-store";
import { useSpacesStore } from "../../stores/spaces-store";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { useDailyNoteShortcut } from "../daily-note";
import { useNewItemShortcuts } from "../new-item";
import { Essentials } from "./essentials";
import { SidebarFooter } from "./footer/sidebar-footer";
import { QuickActions } from "./quick-actions/quick-actions";
import type { MenuPoint } from "./row-menu/popup-menu";
import { SearchBox } from "./search/search-box";
import { useSearchStore } from "./search/search-store";
import { SidebarContextMenu } from "./sidebar-menu/sidebar-context-menu";
import { useSpaceSwipe } from "./swipe/use-space-swipe";
import { SidebarTopBar } from "./top-bar/sidebar-top-bar";
import { TreeView } from "./tree/tree-view";
import "./sidebar.css";
import "./sidebar-rows.css";
import "./sidebar-menu.css";
import "./sidebar-bar.css";

export function Sidebar() {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const selectedId = useTreeStore((state) => state.selectedId);
  const treeSpaceId = useTreeStore((state) => state.spaceId);
  const loadTree = useTreeStore((state) => state.load);
  const clearSearch = useSearchStore((state) => state.clear);
  const sidebarRef = useRef<HTMLElement>(null);
  const slideRef = useRef<HTMLDivElement>(null);
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  useSpaceSwipe(sidebarRef, slideRef);
  useNewItemShortcuts();
  useDailyNoteShortcut();

  useEffect(() => {
    if (activeSpaceId === null) return;
    clearSearch();
    loadTree(activeSpaceId).catch((error) => useToastStore.getState().show(String(error)));
  }, [activeSpaceId, loadTree, clearSearch]);

  useEffect(() => {
    if (activeSpaceId === null || selectedId === null || treeSpaceId !== activeSpaceId) return;
    useNavHistoryStore.getState().visit(activeSpaceId, selectedId);
  }, [activeSpaceId, selectedId, treeSpaceId]);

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
      <SidebarTopBar />
      <SearchBox />
      <QuickActions />
      <Essentials />
      <div className="sb-slide" ref={slideRef}>
        <TreeView space={activeSpace} />
      </div>
      <SidebarFooter />
      {menuAt && <SidebarContextMenu at={menuAt} onClose={() => setMenuAt(null)} />}
    </aside>
  );
}
