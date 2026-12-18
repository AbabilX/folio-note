import { useEffect, useRef } from "react";
import { useSpacesStore } from "../../stores/spaces-store";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { TrashButton } from "../page-menu";
import { SpaceHeader } from "./space-header/space-header";
import { SpaceSwitcher } from "./space-switcher/space-switcher";
import { SearchBox } from "./search/search-box";
import { useSearchStore } from "./search/search-store";
import { useSpaceSwipe } from "./swipe/use-space-swipe";
import { TreeView } from "./tree/tree-view";
import "./sidebar.css";
import "./sidebar-rows.css";
import "./sidebar-menu.css";

export function Sidebar() {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const loadTree = useTreeStore((state) => state.load);
  const clearSearch = useSearchStore((state) => state.clear);
  const sidebarRef = useRef<HTMLElement>(null);
  const { onWheel, offset, animating } = useSpaceSwipe(sidebarRef);

  useEffect(() => {
    if (activeSpaceId === null) return;
    clearSearch();
    loadTree(activeSpaceId).catch((error) => useToastStore.getState().show(String(error)));
  }, [activeSpaceId, loadTree, clearSearch]);

  const activeSpace = spaces.find((space) => space.id === activeSpaceId) ?? null;

  return (
    <aside className="sb" ref={sidebarRef} onWheel={onWheel}>
      <div className="sb-drag" data-tauri-drag-region />
      <SearchBox />
      <div
        className={`sb-slide ${animating ? "sb-slide-animating" : ""}`}
        style={{ transform: `translateX(${offset}px)` }}
      >
        <SpaceHeader space={activeSpace} />
        <TreeView />
      </div>
      <TrashButton />
      <SpaceSwitcher />
    </aside>
  );
}
