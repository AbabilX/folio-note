import { useState, type DragEvent } from "react";
import { useSpacesStore } from "../../../stores/spaces-store";
import type { Space } from "../../../lib/types";

const SPACE_DRAG_TYPE = "application/x-folio-space";

function carriesSpace(event: DragEvent): boolean {
  return event.dataTransfer.types.includes(SPACE_DRAG_TYPE);
}

// Native drag to reorder spaces; works for any element that spreads `dragPropsFor(space)`.
export function useSpaceReorder() {
  const [draggedId, setDraggedId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);

  function finish() {
    setDraggedId(null);
    setOverId(null);
  }

  function dragPropsFor(space: Space) {
    return {
      draggable: true,
      onDragStart: (event: DragEvent) => {
        event.dataTransfer.setData(SPACE_DRAG_TYPE, String(space.id));
        event.dataTransfer.effectAllowed = "move";
        setDraggedId(space.id);
      },
      onDragOver: (event: DragEvent) => {
        if (draggedId === null || !carriesSpace(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        if (overId !== space.id) setOverId(space.id);
      },
      onDragLeave: (event: DragEvent) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOverId(null);
      },
      onDrop: (event: DragEvent) => {
        event.preventDefault();
        const { spaces, move } = useSpacesStore.getState();
        const targetIndex = spaces.findIndex((item) => item.id === space.id);
        const moving = draggedId;
        finish();
        // The target may have been deleted (by an agent) mid-drag; move() also ignores an unknown dragged id.
        if (moving === null || targetIndex === -1) return;
        void move(moving, targetIndex);
      },
      onDragEnd: finish,
    };
  }

  function dragClassFor(space: Space): string {
    if (space.id === draggedId) return " sb-space-dragging";
    if (space.id === overId && draggedId !== null) return " sb-space-drop-over";
    return "";
  }

  return { dragPropsFor, dragClassFor };
}

export type SpaceReorder = ReturnType<typeof useSpaceReorder>;
