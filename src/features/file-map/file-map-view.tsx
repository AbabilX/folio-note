import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, ChartNetworkIcon, RefreshIcon } from "@hugeicons/core-free-icons";
import { PanelToggles, SidebarToggleWhenHidden } from "../../app/topbar";
import { notes } from "../../lib/api-notes";
import type { FileMap } from "../../lib/types";
import { useFileMapStore } from "../../stores/file-map-store";
import { useSpacesStore } from "../../stores/spaces-store";
import { useTreeStore } from "../../stores/tree-store";
import { useLiveSyncStore } from "../live-sync";
import { useSplitHeader } from "../split-view";
import { useGraphCanvas } from "./canvas/use-graph-canvas";
import { buildVisibleGraph } from "./model/filter-graph";
import { MapControls } from "./map-controls";
import { openMapNode } from "./open-map-node";
import "./file-map.css";

const EMPTY_MAP: FileMap = { nodes: [], edges: [] };
const ZOOM_STEP = 1.25;

export function FileMapView() {
  const { split } = useSplitHeader();
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const selectedId = useTreeStore((state) => state.selectedId);
  const treeNodes = useTreeStore((state) => state.nodes);
  const liveTick = useLiveSyncStore((state) => state.tick);
  const scope = useFileMapStore((state) => state.scope);
  const showFolders = useFileMapStore((state) => state.showFolders);
  const query = useFileMapStore((state) => state.query);
  const closeMap = useFileMapStore((state) => state.closeMap);
  const setScope = useFileMapStore((state) => state.setScope);

  const [data, setData] = useState<FileMap | null>(null);
  const [error, setError] = useState<string | null>(null);
  const seqRef = useRef(0);

  const targetSpaceId = scope === "all" ? null : activeSpaceId;
  const activeSpace = spaces.find((space) => space.id === activeSpaceId);
  const spaceName = activeSpace?.name ?? "Space";

  const loadMap = useCallback(async () => {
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

  useEffect(() => {
    void loadMap();
  }, [loadMap, liveTick, treeNodes]);

  const visibleGraph = useMemo(
    () => buildVisibleGraph(data ?? EMPTY_MAP, { showFolders, query }),
    [data, showFolders, query],
  );

  const resetKey = `${scope}:${targetSpaceId ?? "all"}`;
  const { canvasRef, zoomBy, fitToView } = useGraphCanvas({
    graph: visibleGraph,
    resetKey,
    selectedId,
    onOpenNode: (node, beside) => void openMapNode(node, beside),
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const tag = (event.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (event.key === "Escape") {
        event.preventDefault();
        closeMap();
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomBy(ZOOM_STEP);
      } else if (event.key === "-") {
        event.preventDefault();
        zoomBy(1 / ZOOM_STEP);
      } else if (event.key === "0") {
        event.preventDefault();
        fitToView();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeMap, fitToView, zoomBy]);

  const isLoading = data === null && error === null;
  const isEmpty = data !== null && visibleGraph.nodes.length === 0;

  return (
    <div className="fm-view">
      {!split && (
        <div className="topbar fm-topbar" data-tauri-drag-region>
          <SidebarToggleWhenHidden />
          <span className="fm-heading">
            <HugeiconsIcon icon={ChartNetworkIcon} size={15} strokeWidth={1.6} />
            <span>{scope === "all" ? "All spaces" : spaceName}</span>
          </span>
          <div className="topbar-space" data-tauri-drag-region />
          <button className="topbar-button" title="Close file map (Esc)" aria-label="Close file map" onClick={closeMap}>
            <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.6} />
          </button>
          <PanelToggles />
        </div>
      )}

      <div className="fm-stage">
        <canvas
          ref={canvasRef}
          className="fm-canvas"
          aria-label={`File map showing ${visibleGraph.nodes.length} items and ${visibleGraph.edges.length} connections`}
        />

        {split && (
          <div className="fm-pill fm-pill-close">
            <button className="fm-zoom-btn" title="Close file map (Esc)" aria-label="Close file map" onClick={closeMap}>
              <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.7} />
            </button>
          </div>
        )}

        {!isLoading && !error && (
          <MapControls
            nodeCount={visibleGraph.nodes.length}
            edgeCount={visibleGraph.edges.length}
            spaceName={spaceName}
            hasMultipleSpaces={spaces.length > 1}
            onZoomIn={() => zoomBy(ZOOM_STEP)}
            onZoomOut={() => zoomBy(1 / ZOOM_STEP)}
            onFit={fitToView}
          />
        )}

        {isLoading && (
          <div className="fm-state" role="status">
            <span>Loading file map…</span>
          </div>
        )}

        {error && (
          <div className="fm-state" role="alert">
            <p className="fm-state-title">Could not load the file map</p>
            <p className="fm-state-detail">{error}</p>
            <button className="fm-action" onClick={() => void loadMap()}>
              <HugeiconsIcon icon={RefreshIcon} size={14} strokeWidth={1.7} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isEmpty && !error && (
          <div className="fm-state">
            <p className="fm-state-title">No notes in this view yet</p>
            <p className="fm-state-detail">Create a page or link notes with @ mentions to see connections here.</p>
            {scope === "space" && spaces.length > 1 && (
              <button className="fm-action" onClick={() => setScope("all")}>
                Show all spaces
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
