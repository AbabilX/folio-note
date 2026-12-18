import { useEffect, useState, type DragEvent } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useLiveSyncStore } from "../../live-sync/live-sync-store";
import { carriesNode } from "../drag-drop/drag-data";
import { useDragStore } from "../drag-drop/drag-store";
import { carriesTile } from "./drag/tile-drag";
import { EssentialTile } from "./essential-tile";
import { useEssentialsStore } from "./essentials-store";
import { MAX_ESSENTIALS } from "./model/essentials-rules";
import { PinDropZone, pinDraggedRow } from "./pin-drop-zone";
import "./essentials.css";

function EssentialsGrid({ pins }: { pins: TreeNode[] }) {
  function onDragOver(event: DragEvent) {
    const rowFits = carriesNode(event) && pins.length < MAX_ESSENTIALS;
    if (!carriesTile(event) && !rowFits) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onDrop(event: DragEvent) {
    if (carriesNode(event)) return pinDraggedRow(event);
    if (!carriesTile(event)) return;
    event.preventDefault();
    event.stopPropagation();
    const essentials = useEssentialsStore.getState();
    if (essentials.draggingTileId !== null) essentials.move(essentials.draggingTileId, pins.length - 1);
  }

  return (
    <div className="es-grid" onDragOver={onDragOver} onDrop={onDrop}>
      {pins.map((node, index) => (
        <EssentialTile key={node.id} node={node} index={index} />
      ))}
    </div>
  );
}

function useShownAfterDragStart(dragging: boolean) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (!dragging) {
      setShown(false);
      return;
    }
    const timer = window.setTimeout(() => setShown(true), 60);
    return () => window.clearTimeout(timer);
  }, [dragging]);
  return shown;
}

export function Essentials() {
  const pins = useEssentialsStore((state) => state.pins);
  const rowDragging = useDragStore((state) => state.draggedId !== null);
  const nodes = useTreeStore((state) => state.nodes);
  const liveTick = useLiveSyncStore((state) => state.tick);

  useEffect(() => {
    useEssentialsStore.getState().load();
  }, [nodes, liveTick]);

  const showZone = useShownAfterDragStart(rowDragging);

  return (
    <div className={pins.length > 0 ? "es" : "es es-empty"} role="group" aria-label="Essentials">
      {pins.length > 0 && <EssentialsGrid pins={pins} />}
      {showZone && <PinDropZone pinCount={pins.length} />}
    </div>
  );
}
