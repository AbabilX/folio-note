import type { DragEvent } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { carriesFiles, carriesNode, droppedFiles, putNodeId } from "./drag-data";
import { useDragStore } from "./drag-store";
import { dropTooDeep, dropZone, resolveDrop } from "./drop-target";

function zoneFor(event: DragEvent, node: TreeNode) {
  const box = event.currentTarget.getBoundingClientRect();
  return dropZone(event.clientY - box.top, box.height, node.kind !== "file");
}

function uploadParentFor(node: TreeNode) {
  return node.kind === "file" ? node.parent_id : node.id;
}

function blockDrop(event: DragEvent) {
  event.preventDefault();
  event.stopPropagation();
  event.dataTransfer.dropEffect = "none";
  useDragStore.getState().setHover(null);
}

export function useRowDrop(node: TreeNode) {
  const hover = useDragStore((state) => (state.hover?.id === node.id ? state.hover.zone : null));
  const { start, setHover, end } = useDragStore.getState();

  function onDragStart(event: DragEvent) {
    putNodeId(event, node.id);
    start(node.id);
  }

  function onDragOver(event: DragEvent) {
    if (carriesFiles(event)) {
      event.preventDefault();
      event.stopPropagation();
      setHover({ id: node.id, zone: node.kind === "file" ? "below" : "inside" });
      return;
    }
    if (!carriesNode(event)) return;
    const draggedId = useDragStore.getState().draggedId;
    const zone = zoneFor(event, node);
    const nodes = useTreeStore.getState().nodes;
    const place = draggedId === null ? null : resolveDrop(nodes, draggedId, node.id, zone);
    if (draggedId === null || !place) {
      setHover(null);
      return;
    }
    if (dropTooDeep(nodes, draggedId, place)) {
      blockDrop(event);
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    setHover({ id: node.id, zone });
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    const tree = useTreeStore.getState();
    const draggedId = useDragStore.getState().draggedId;
    end();
    if (carriesFiles(event)) {
      tree.uploadFiles(uploadParentFor(node), droppedFiles(event));
      return;
    }
    if (draggedId === null) return;
    const place = resolveDrop(tree.nodes, draggedId, node.id, zoneFor(event, node));
    if (!place || dropTooDeep(tree.nodes, draggedId, place)) return;
    if (place.parentId !== null && !tree.openFolders.includes(place.parentId)) tree.toggleFolder(place.parentId);
    tree.move(draggedId, place.parentId, place.index);
  }

  function onDragLeave(event: DragEvent) {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setHover(null);
  }

  return { hover, dragProps: { draggable: true, onDragStart, onDragOver, onDrop, onDragLeave, onDragEnd: end } };
}
