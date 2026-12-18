import { useState, type DragEvent } from "react";
import type { PaneName } from "../model/drop-plan";
import { placeTab } from "../tabs/main-tab-actions";
import { draggedTabOf, endTabDrag } from "./tab-drag";

export function useTabDrop(pane: PaneName, tabCount: number) {
  const [overIndex, setOverIndex] = useState<number | null>(null);

  function accept(event: DragEvent, index: number) {
    if (!draggedTabOf(event)) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    setOverIndex(index);
  }

  function drop(event: DragEvent, index: number) {
    const dragged = draggedTabOf(event);
    if (!dragged) return;
    event.preventDefault();
    event.stopPropagation();
    setOverIndex(null);
    endTabDrag();
    placeTab(dragged.pane, pane, dragged.key, index);
  }

  function leave(event: DragEvent) {
    const next = event.relatedTarget;
    if (!(next instanceof Node) || !event.currentTarget.contains(next)) setOverIndex(null);
  }

  return {
    overIndex,
    targetProps: (index: number) => ({
      onDragOver: (event: DragEvent) => accept(event, index),
      onDrop: (event: DragEvent) => drop(event, index),
    }),
    barProps: {
      onDragOver: (event: DragEvent) => accept(event, tabCount),
      onDrop: (event: DragEvent) => drop(event, tabCount),
      onDragLeave: leave,
    },
  };
}
