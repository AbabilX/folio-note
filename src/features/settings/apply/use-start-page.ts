import { useEffect, useRef } from "react";
import { useSettingsStore } from "../../../stores/settings-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useTreeStore } from "../../../stores/tree-store";
import { LAST_PAGE_KEY, parseLastPage } from "./last-page";
import { useRememberFolders } from "./use-remember-folders";

export function useStartPage() {
  const startIn = useSettingsStore.getState().startIn;
  const pending = useRef(startIn === "last-page" ? parseLastPage(localStorage.getItem(LAST_PAGE_KEY)) : null);
  const spaces = useSpacesStore((state) => state.spaces);
  const treeSpaceId = useTreeStore((state) => state.spaceId);
  const nodes = useTreeStore((state) => state.nodes);
  const selectedId = useTreeStore((state) => state.selectedId);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  useRememberFolders();

  useEffect(() => {
    const target = pending.current;
    if (!target || spaces.length === 0) return;
    if (!spaces.some((space) => space.id === target.spaceId)) {
      pending.current = null;
      return;
    }
    if (activeSpaceId !== target.spaceId) useSpacesStore.getState().switchTo(target.spaceId);
  }, [spaces, activeSpaceId]);

  useEffect(() => {
    const target = pending.current;
    if (!target || treeSpaceId !== target.spaceId) return;
    pending.current = null;
    if (nodes.some((node) => node.id === target.pageId)) useTreeStore.getState().select(target.pageId);
  }, [treeSpaceId, nodes]);

  useEffect(() => {
    if (pending.current || treeSpaceId === null || selectedId === null) return;
    localStorage.setItem(LAST_PAGE_KEY, JSON.stringify({ spaceId: treeSpaceId, pageId: selectedId }));
  }, [treeSpaceId, selectedId]);
}
