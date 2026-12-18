import type { DragEvent as ReactDragEvent } from "react";
import { useEssentialsStore } from "../essentials-store";

const TILE_TYPE = "application/x-folio-essential";
const GRID_SELECTOR = ".es-grid";

let droppedOutsideGrid = false;

function hasTile(event: DragEvent): boolean {
  return Boolean(event.dataTransfer?.types.includes(TILE_TYPE));
}

function allowDropAnywhere(event: DragEvent) {
  if (hasTile(event)) event.preventDefault();
}

function noteDropPlace(event: DragEvent) {
  if (!hasTile(event)) return;
  event.preventDefault();
  const target = event.target as Element | null;
  droppedOutsideGrid = !target?.closest?.(GRID_SELECTOR);
}

export function carriesTile(event: ReactDragEvent): boolean {
  return event.dataTransfer.types.includes(TILE_TYPE);
}

export function startTileDrag(event: ReactDragEvent, nodeId: number) {
  event.dataTransfer.setData(TILE_TYPE, String(nodeId));
  event.dataTransfer.effectAllowed = "move";
  droppedOutsideGrid = false;
  window.addEventListener("dragover", allowDropAnywhere, true);
  window.addEventListener("drop", noteDropPlace, true);
  useEssentialsStore.getState().setDraggingTile(nodeId);
}

export function finishTileDrag(nodeId: number) {
  window.removeEventListener("dragover", allowDropAnywhere, true);
  window.removeEventListener("drop", noteDropPlace, true);
  const essentials = useEssentialsStore.getState();
  essentials.setDraggingTile(null);
  if (droppedOutsideGrid) essentials.unpin(nodeId);
  droppedOutsideGrid = false;
}
