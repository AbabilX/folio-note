import { useState, type DragEvent } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { carriesFiles, carriesNode, droppedFiles } from "./drag-data";
import { useDragStore } from "./drag-store";
import { rootEnd } from "./drop-target";

export function useRootDrop() {
  const [active, setActive] = useState(false);

  function onDragOver(event: DragEvent) {
    if (!carriesFiles(event) && !carriesNode(event)) return;
    event.preventDefault();
    useDragStore.getState().setHover(null);
    setActive(true);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setActive(false);
    const tree = useTreeStore.getState();
    const draggedId = useDragStore.getState().draggedId;
    useDragStore.getState().end();
    if (carriesFiles(event)) {
      tree.uploadFiles(null, droppedFiles(event));
      return;
    }
    if (draggedId === null) return;
    const place = rootEnd(tree.nodes, draggedId);
    tree.move(draggedId, place.parentId, place.index);
  }

  function onDragLeave(event: DragEvent) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setActive(false);
  }

  return { active, rootDropProps: { onDragOver, onDrop, onDragLeave } };
}
