import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { notes } from "../../lib/api-notes";
import type { FileMap } from "../../lib/types";
import type { MapScope } from "../../stores/file-map-store";
import { useSpacesStore } from "../../stores/spaces-store";
import { useTreeStore } from "../../stores/tree-store";
import { useLiveSyncStore } from "../live-sync";
import { spaceTintColor } from "./model/space-tint";

export function useFileMapData(scope: MapScope) {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const treeNodes = useTreeStore((state) => state.nodes);
  const liveTick = useLiveSyncStore((state) => state.tick);

  const [data, setData] = useState<FileMap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const targetSpaceId = scope === "all" ? null : activeSpaceId;
  const spaceNameById = useMemo(() => new Map(spaces.map((space) => [space.id, space.name])), [spaces]);
  const spaceName = (activeSpaceId !== null ? spaceNameById.get(activeSpaceId) : null) ?? "Space";

  const spaceTints = useMemo(() => {
    if (scope !== "all" || spaces.length < 2) return null;
    return new Map(spaces.map((space, index) => [space.id, spaceTintColor(index)]));
  }, [scope, spaces]);

  const reload = useCallback(async () => {
    if (scope === "space" && targetSpaceId === null) return;
    const token = ++seqRef.current;
    try {
      const next = await notes.getFileMap(targetSpaceId);
      if (token !== seqRef.current) return;
      setData(next);
      setError(null);
    } catch (err) {
      if (token !== seqRef.current) return;
      setError(String(err));
    }
  }, [scope, targetSpaceId]);

  useEffect(() => { void reload(); }, [reload, liveTick, treeNodes]);

  return { data, error, reload, spaces, targetSpaceId, spaceName, spaceNameById, spaceTints };
}

interface MapKeyOptions {
  searchInputRef: RefObject<HTMLInputElement | null>;
  hasContextMenu: boolean;
  hasFocus: boolean;
  hasQuery: boolean;
  onCloseMenu: () => void;
  onClearFocus: () => void;
  onClearQuery: () => void;
  onCloseMap: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
}

export function useFileMapKeys(options: MapKeyOptions) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.key === "/") {
        event.preventDefault();
        options.searchInputRef.current?.focus();
      } else if (event.key === "Escape") {
        event.preventDefault();
        if (options.hasContextMenu) options.onCloseMenu();
        else if (options.hasFocus) options.onClearFocus();
        else if (options.hasQuery) options.onClearQuery();
        else options.onCloseMap();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        options.onZoomIn();
      } else if (event.key === "-") {
        event.preventDefault();
        options.onZoomOut();
      } else if (event.key === "0") {
        event.preventDefault();
        options.onFit();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [options]);
}
