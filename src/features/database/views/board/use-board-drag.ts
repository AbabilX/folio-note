import { useState, type DragEvent } from "react";
import { edgeStep, slotFromMiddles } from "./model/drag-math";

export interface BoardDrag {
  rowId: number;
  fromKey: string;
  toKey: string | null;
  slot: number;
}

const DRAG_TYPE = "application/x-folio-database-part";

function slotAt(column: Element, pointer: number): number {
  const middles = [...column.querySelectorAll("[data-card]")].map((card) => {
    const box = card.getBoundingClientRect();
    return box.top + box.height / 2;
  });
  return slotFromMiddles(middles, pointer);
}

export function useBoardDrag(onDrop: (rowId: number, fromKey: string, toKey: string, slot: number) => void) {
  const [drag, setDrag] = useState<BoardDrag | null>(null);
  const end = () => setDrag(null);

  function start(event: DragEvent, rowId: number, fromKey: string) {
    event.stopPropagation();
    event.dataTransfer.setData(DRAG_TYPE, String(rowId));
    event.dataTransfer.effectAllowed = "move";
    setDrag({ rowId, fromKey, toKey: null, slot: 0 });
  }

  function over(event: DragEvent, toKey: string) {
    if (!drag) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    const slot = slotAt(event.currentTarget, event.clientY);
    if (toKey !== drag.toKey || slot !== drag.slot) setDrag({ ...drag, toKey, slot });
  }

  function scroll(event: DragEvent<HTMLElement>) {
    if (!drag) return;
    const board = event.currentTarget;
    const box = board.getBoundingClientRect();
    board.scrollBy(edgeStep(event.clientX, box.left, box.right), edgeStep(event.clientY, box.top, box.bottom));
  }

  function drop(event: DragEvent, toKey: string) {
    if (!drag) return;
    event.preventDefault();
    event.stopPropagation();
    end();
    onDrop(drag.rowId, drag.fromKey, toKey, slotAt(event.currentTarget, event.clientY));
  }

  return { drag, start, over, scroll, drop, end };
}

export type BoardDragging = ReturnType<typeof useBoardDrag>;
