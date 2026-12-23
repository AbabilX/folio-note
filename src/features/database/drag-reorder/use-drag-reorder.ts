import { useState, type DragEvent } from "react";
import { indexAfterDrop, slotAt } from "./drop-slot";
import "./drop-mark.css";

interface DragState {
  from: number;
  slot: number | null;
}

interface DragReorderInput {
  axis: "x" | "y";
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
}

const DRAG_TYPE = "application/x-folio-database-part";

export function useDragReorder({ axis, disabled = false, onMove }: DragReorderInput) {
  const [drag, setDrag] = useState<DragState | null>(null);

  function start(event: DragEvent, from: number) {
    event.stopPropagation();
    event.dataTransfer.setData(DRAG_TYPE, String(from));
    event.dataTransfer.effectAllowed = "move";
    setDrag({ from, slot: null });
  }

  function over(event: DragEvent, index: number) {
    if (!drag) return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = "move";
    const box = event.currentTarget.getBoundingClientRect();
    const slot = axis === "x" ? slotAt(index, event.clientX, box.left, box.width) : slotAt(index, event.clientY, box.top, box.height);
    if (slot !== drag.slot) setDrag({ ...drag, slot });
  }

  function drop(event: DragEvent) {
    if (!drag) return;
    event.preventDefault();
    event.stopPropagation();
    setDrag(null);
    const to = drag.slot === null ? drag.from : indexAfterDrop(drag.from, drag.slot);
    if (to !== drag.from) onMove(drag.from, to);
  }

  function dropMark(index: number, count: number): "before" | "after" | undefined {
    if (!drag || drag.slot === null || indexAfterDrop(drag.from, drag.slot) === drag.from) return undefined;
    if (drag.slot === index) return "before";
    return drag.slot === count && index === count - 1 ? "after" : undefined;
  }

  return {
    handleProps: (index: number) => ({
      draggable: !disabled,
      onDragStart: (event: DragEvent) => start(event, index),
      onDragEnd: () => setDrag(null),
    }),
    targetProps: (index: number, count: number) => ({
      onDragOver: (event: DragEvent) => over(event, index),
      onDrop: drop,
      "data-drop": dropMark(index, count),
      "data-dragged": drag?.from === index || undefined,
    }),
  };
}
