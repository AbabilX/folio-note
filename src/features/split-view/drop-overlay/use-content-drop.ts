import { useEffect, useRef, useState, type DragEvent, type RefObject } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { carriesNode } from "../../sidebar/drag-drop/drag-data";
import { useDragStore } from "../../sidebar/drag-drop/drag-store";
import type { PaneTab } from "../model/pane-tabs";
import { applyDrop } from "./apply-drop";
import { tabForNode } from "./dragged-tab";
import { previewAt, type DropPreview } from "./drop-preview";

function draggedTab(event: DragEvent): PaneTab | null {
  if (!carriesNode(event)) return null;
  const draggedId = useDragStore.getState().draggedId;
  return tabForNode(useTreeStore.getState().nodes.find((node) => node.id === draggedId));
}

function isOutside(event: DragEvent, element: HTMLElement) {
  const box = element.getBoundingClientRect();
  const { clientX: x, clientY: y } = event;
  return x <= box.left || x >= box.right || y <= box.top || y >= box.bottom;
}

function sameBox(a: DropPreview | null, b: DropPreview | null) {
  return JSON.stringify(a?.box ?? null) === JSON.stringify(b?.box ?? null);
}

export function useContentDrop(containerRef: RefObject<HTMLDivElement | null>) {
  const [preview, setPreview] = useState<DropPreview | null>(null);
  const previewRef = useRef<DropPreview | null>(null);
  const dragging = useDragStore((state) => state.draggedId !== null);

  function show(next: DropPreview | null) {
    const changed = !sameBox(previewRef.current, next);
    previewRef.current = next;
    if (changed) setPreview(next);
  }

  useEffect(() => {
    if (!dragging) show(null);
  }, [dragging]);

  function onDragOver(event: DragEvent) {
    const container = containerRef.current;
    const tab = draggedTab(event);
    if (!container || !tab) return;
    event.preventDefault();
    event.stopPropagation();
    const next = previewAt(event, container, tab) ?? previewRef.current;
    event.dataTransfer.dropEffect = next?.box ? "move" : "none";
    show(next);
  }

  function onDragLeave(event: DragEvent) {
    const container = containerRef.current;
    if (container && isOutside(event, container)) show(null);
  }

  function onDrop(event: DragEvent) {
    const container = containerRef.current;
    const tab = draggedTab(event);
    if (!container || !tab) return;
    event.preventDefault();
    event.stopPropagation();
    const last = previewAt(event, container, tab) ?? previewRef.current;
    show(null);
    useDragStore.getState().end();
    if (last) applyDrop(last.plan.action);
  }

  const dropProps = {
    onDragEnterCapture: onDragOver,
    onDragOverCapture: onDragOver,
    onDropCapture: onDrop,
    onDragLeave,
  };
  return { box: preview?.box ?? null, dropProps };
}
