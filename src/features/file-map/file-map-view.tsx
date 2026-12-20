import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshIcon } from "@hugeicons/core-free-icons";
import type { FileMap, MapNode } from "../../lib/types";
import { useFileMapStore, type FocusDepth } from "../../stores/file-map-store";
import { useTreeStore } from "../../stores/tree-store";
import { useSplitHeader } from "../split-view";
import { useGraphCanvas } from "./canvas/use-graph-canvas";
import { buildVisibleGraph } from "./model/filter-graph";
import { MapDock } from "./map-dock";
import { MapNodeMenu } from "./map-node-menu";
import { MapFocusBanner, MapHoverChip, MapTopChrome } from "./map-overlays";
import { openMapNode } from "./open-map-node";
import { useFileMapData, useFileMapKeys } from "./use-file-map-data";
import "./file-map.css";
import "./file-map-dock.css";
import "./file-map-popovers.css";
import { LiquidFill } from "../../components/liquid-fill";

const EMPTY_MAP: FileMap = { nodes: [], edges: [] };
const ZOOM_STEP = 1.25;

export function FileMapView() {
  const { split } = useSplitHeader();
  const selectedId = useTreeStore((state) => state.selectedId);
  const scope = useFileMapStore((state) => state.scope);
  const showFolders = useFileMapStore((state) => state.showFolders);
  const showFiles = useFileMapStore((state) => state.showFiles);
  const hideOrphans = useFileMapStore((state) => state.hideOrphans);
  const query = useFileMapStore((state) => state.query);
  const focusNodeId = useFileMapStore((state) => state.focusNodeId);
  const focusDepth = useFileMapStore((state) => state.focusDepth);
  const closeMap = useFileMapStore((state) => state.closeMap);
  const setScope = useFileMapStore((state) => state.setScope);
  const setQuery = useFileMapStore((state) => state.setQuery);
  const setFocus = useFileMapStore((state) => state.setFocus);
  const setFocusDepth = useFileMapStore((state) => state.setFocusDepth);
  const clearFocus = useFileMapStore((state) => state.clearFocus);

  const [matchIndex, setMatchIndex] = useState(0);
  const [contextMenu, setContextMenu] = useState<{ node: MapNode; at: { x: number; y: number } } | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const { data, error, reload, spaces, targetSpaceId, spaceName, spaceNameById, spaceTints } = useFileMapData(scope);

  const visibleGraph = useMemo(
    () => buildVisibleGraph(data ?? EMPTY_MAP, { showFolders, showFiles, hideOrphans, query, focusNodeId, focusDepth }),
    [data, showFolders, showFiles, hideOrphans, query, focusNodeId, focusDepth],
  );

  useEffect(() => {
    if (data && focusNodeId !== null && visibleGraph.activeFocusId === null) clearFocus();
  }, [data, focusNodeId, visibleGraph.activeFocusId, clearFocus]);

  const safeMatchIndex = visibleGraph.matchedList.length > 0 ? matchIndex % visibleGraph.matchedList.length : 0;
  const searchTargetId = visibleGraph.matchedList[safeMatchIndex] ?? null;

  const focusNode = useCallback((node: MapNode, depth?: FocusDepth) => setFocus(node.id, depth), [setFocus]);

  const { canvasRef, zoomBy, fitToView, flyToNode, hoveredId } = useGraphCanvas({
    graph: visibleGraph,
    resetKey: `${scope}:${targetSpaceId ?? "all"}`,
    selectedId,
    searchTargetId,
    spaceTints,
    onOpenNode: (node, beside) => void openMapNode(node, beside),
    onFocusNode: (node) => focusNode(node, 1),
    onContextNode: (node, at) => setContextMenu({ node, at }),
  });

  useEffect(() => {
    setMatchIndex(0);
    const first = visibleGraph.matchedList[0];
    if (first !== undefined) flyToNode(first);
  }, [query, flyToNode, visibleGraph.matchedList]);

  useEffect(() => {
    if (visibleGraph.activeFocusId !== null) fitToView();
  }, [visibleGraph.activeFocusId, focusDepth, fitToView]);

  const stepMatch = useCallback((delta: number) => {
    const list = visibleGraph.matchedList;
    if (list.length === 0) return;
    const next = (safeMatchIndex + delta + list.length) % list.length;
    setMatchIndex(next);
    flyToNode(list[next]);
  }, [visibleGraph.matchedList, safeMatchIndex, flyToNode]);

  useFileMapKeys({
    searchInputRef,
    hasContextMenu: contextMenu !== null,
    hasFocus: visibleGraph.activeFocusId !== null,
    hasQuery: query.length > 0,
    onCloseMenu: () => setContextMenu(null),
    onClearFocus: clearFocus,
    onClearQuery: () => setQuery(""),
    onCloseMap: closeMap,
    onZoomIn: () => zoomBy(ZOOM_STEP),
    onZoomOut: () => zoomBy(1 / ZOOM_STEP),
    onFit: fitToView,
  });

  const focusedNode = visibleGraph.activeFocusId !== null
    ? visibleGraph.nodes.find((node) => node.id === visibleGraph.activeFocusId) ?? null
    : null;
  const hoveredNode = hoveredId !== null ? visibleGraph.nodes.find((node) => node.id === hoveredId) ?? null : null;
  const focusCandidateId = selectedId !== null && (data?.nodes.some((n) => n.id === selectedId) ?? false) ? selectedId : null;
  const isLoading = data === null && error === null;
  const isEmpty = data !== null && visibleGraph.nodes.length === 0;

  return (
    <div className="fm-view">
      <div className="fm-stage">
        <canvas
          ref={canvasRef}
          className="fm-canvas"
          aria-label={`File map showing ${visibleGraph.nodes.length} items and ${visibleGraph.edges.length} connections`}
        />

        <MapTopChrome split={split} scopeLabel={scope === "all" ? "All spaces" : spaceName} onClose={closeMap} />

        {focusedNode && (
          <MapFocusBanner node={focusedNode} depth={focusDepth} onChangeDepth={setFocusDepth} onClear={clearFocus} />
        )}

        {hoveredNode && !contextMenu && (
          <MapHoverChip
            node={hoveredNode}
            degree={visibleGraph.degrees.get(hoveredNode.id) ?? 0}
            spaceName={scope === "all" ? spaceNameById.get(hoveredNode.space_id) : undefined}
          />
        )}

        {!isLoading && !error && (
          <MapDock
            inputRef={searchInputRef}
            nodeCount={visibleGraph.nodes.length}
            edgeCount={visibleGraph.edges.length}
            matchCount={visibleGraph.matchedList.length}
            matchIndex={safeMatchIndex}
            spaceName={spaceName}
            hasMultipleSpaces={spaces.length > 1}
            activeFocusId={visibleGraph.activeFocusId}
            focusCandidateId={focusCandidateId}
            onStepMatch={stepMatch}
            onFocusCandidate={(id, depth) => setFocus(id, depth)}
            onZoomIn={() => zoomBy(ZOOM_STEP)}
            onZoomOut={() => zoomBy(1 / ZOOM_STEP)}
            onFit={fitToView}
          />
        )}

        {contextMenu && (
          <MapNodeMenu
            node={contextMenu.node}
            at={contextMenu.at}
            isFocused={visibleGraph.activeFocusId === contextMenu.node.id}
            onOpen={(beside) => void openMapNode(contextMenu.node, beside)}
            onFocus={(depth) => focusNode(contextMenu.node, depth)}
            onClearFocus={clearFocus}
            onClose={() => setContextMenu(null)}
          />
        )}

        {isLoading && <div className="fm-state"><LiquidFill size="md" label="Loading file map" /><span>Loading file map…</span></div>}

        {error && (
          <div className="fm-state" role="alert">
            <p className="fm-state-title">Could not load the file map</p>
            <p className="fm-state-detail">{error}</p>
            <button className="fm-action" onClick={() => void reload()}>
              <HugeiconsIcon icon={RefreshIcon} size={14} strokeWidth={1.7} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {isEmpty && !error && (
          <div className="fm-state">
            <p className="fm-state-title">No items match this view</p>
            <p className="fm-state-detail">Adjust filters below or link notes with @ mentions to see connections here.</p>
            {scope === "space" && spaces.length > 1 && (
              <button className="fm-action" onClick={() => setScope("all")}>Show all spaces</button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
