import { useState, type DragEvent } from "react";

const DRAG_TYPE = "application/x-folio-database-part";
export const NO_DATE = "";

export function useCalendarDrag(onDrop: (rowId: number, day: string) => void) {
  const [drag, setDrag] = useState<{ rowId: number; over: string | null } | null>(null);
  const end = () => setDrag(null);

  return {
    drag,
    end,
    chipProps: (rowId: number, canDrag: boolean) => ({
      draggable: canDrag,
      onDragStart: (event: DragEvent) => {
        event.stopPropagation();
        event.dataTransfer.setData(DRAG_TYPE, String(rowId));
        event.dataTransfer.effectAllowed = "move";
        setDrag({ rowId, over: null });
      },
      onDragEnd: end,
    }),
    dropProps: (day: string) => ({
      "data-over": drag?.over === day || undefined,
      onDragOver: (event: DragEvent) => {
        if (!drag) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (drag.over !== day) setDrag({ ...drag, over: day });
      },
      onDrop: (event: DragEvent) => {
        if (!drag) return;
        event.preventDefault();
        event.stopPropagation();
        end();
        onDrop(drag.rowId, day);
      },
    }),
  };
}

export type CalendarDragging = ReturnType<typeof useCalendarDrag>;
