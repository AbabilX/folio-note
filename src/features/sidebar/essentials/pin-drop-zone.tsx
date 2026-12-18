import { useState, type DragEvent } from "react";
import { carriesNode } from "../drag-drop/drag-data";
import { useDragStore } from "../drag-drop/drag-store";
import { useEssentialsStore } from "./essentials-store";
import { MAX_ESSENTIALS, dropMessage } from "./model/essentials-rules";

export function pinDraggedRow(event: DragEvent) {
  event.preventDefault();
  event.stopPropagation();
  const draggedId = useDragStore.getState().draggedId;
  useDragStore.getState().end();
  if (draggedId !== null) useEssentialsStore.getState().pin(draggedId);
}

export function PinDropZone({ pinCount }: { pinCount: number }) {
  const [over, setOver] = useState(false);
  const full = pinCount >= MAX_ESSENTIALS;

  function onDragOver(event: DragEvent) {
    if (!carriesNode(event)) return;
    event.stopPropagation();
    setOver(true);
    if (full) {
      event.dataTransfer.dropEffect = "none";
      return;
    }
    event.preventDefault();
  }

  function onDrop(event: DragEvent) {
    setOver(false);
    if (!full) pinDraggedRow(event);
  }

  const classes = ["es-drop", over && "es-drop-over", full && "es-drop-full"];

  return (
    <div className={classes.filter(Boolean).join(" ")} onDragOver={onDragOver} onDragLeave={() => setOver(false)} onDrop={onDrop}>
      {dropMessage(pinCount)}
    </div>
  );
}
