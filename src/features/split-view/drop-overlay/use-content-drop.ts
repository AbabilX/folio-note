import { useEffect, useState, type DragEvent, type RefObject } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { carriesNode } from "../../sidebar/drag-drop/drag-data";
import { useDragStore } from "../../sidebar/drag-drop/drag-store";
import { zoneFromPointer, type PaneName } from "../model/drop-plan";
import type { PaneTab } from "../model/pane-tabs";
import { applyDrop } from "./apply-drop";
import { tabForNode } from "./dragged-tab";

export interface DropTarget {
  zone: PaneName;
  tab: PaneTab;
}

function draggedTab(): PaneTab | null {
  const draggedId = useDragStore.getState().draggedId;
  return tabForNode(useTreeStore.getState().nodes.find((node) => node.id === draggedId));
}

function isOutside(event: DragEvent, element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  return x <= box.left || x >= box.right || y <= box.top || y >= box.bottom;
}

export function useContentDrop(containerRef: RefObject<HTMLDivElement | null>) {
  const [target, setTarget] = useState<DropTarget | null>(null);
  const dragging = useDragStore((state) => state.draggedId !== null);

  useEffect(() => {
    if (!dragging) setTarget(null);
  }, [dragging]);

  function targetAt(event: DragEvent): DropTarget | null {
    const container = containerRef.current;
    const tab = draggedTab();
    if (!container || !tab || !carriesNode(event)) return null;
    const box = container.getBoundingClientRect();
    return { zone: zoneFromPointer(event.clientX - box.left, box.width, tab.kind), tab };
  }

  function onDragOver(event: DragEvent) {
    const next = targetAt(event);
    if (!next) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    if (next.zone !== target?.zone) setTarget(next);
  }

  function onDragLeave(event: DragEvent) {
    const container = containerRef.current;
    if (container && isOutside(event, container)) setTarget(null);
  }

  function onDrop(event: DragEvent) {
    const next = targetAt(event);
    if (!next) return;
    event.preventDefault();
    event.stopPropagation();
    setTarget(null);
    useDragStore.getState().end();
    applyDrop(next.zone, next.tab);
  }

  return { target, dropProps: { onDragOver, onDragLeave, onDrop } };
}
