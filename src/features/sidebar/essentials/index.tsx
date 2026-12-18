import { useEffect, useState, type DragEvent } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useLiveSyncStore } from "../../live-sync/live-sync-store";
import { carriesNode } from "../drag-drop/drag-data";
import { useDragStore } from "../drag-drop/drag-store";
import { EssentialTile } from "./essential-tile";
import { useEssentialsStore } from "./essentials-store";
import { MAX_ESSENTIALS, canPin } from "./model/essentials-rules";
import { PinDropZone, pinDraggedRow } from "./pin-drop-zone";
import "./essentials.css";

function EssentialsGrid({ pins }: { pins: TreeNode[] }) {
  function onDragOver(event: DragEvent) {
    if (!carriesNode(event) || pins.length >= MAX_ESSENTIALS) return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onDrop(event: DragEvent) {
    if (carriesNode(event)) pinDraggedRow(event);
  }

  return (
    <div className="es-grid" onDragOver={onDragOver} onDrop={onDrop}>
      {pins.map((node, index) => (
        <EssentialTile key={node.id} node={node} index={index} count={pins.length} />
      ))}
    </div>
  );
}

function draggedCanPin(draggedId: number | null): boolean {
  if (draggedId === null) return false;
  const node = useTreeStore.getState().nodes.find((item) => item.id === draggedId);
  return node !== undefined && canPin(node.kind);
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
  const rowDragging = useDragStore((state) => draggedCanPin(state.draggedId));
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
