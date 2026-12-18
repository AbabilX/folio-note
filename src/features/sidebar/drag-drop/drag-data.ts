import type { DragEvent } from "react";

const NODE_TYPE = "application/x-folio-node";

export function putNodeId(event: DragEvent, id: number) {
  event.dataTransfer.setData(NODE_TYPE, String(id));
  event.dataTransfer.effectAllowed = "move";
}

export function carriesNode(event: DragEvent): boolean {
  return event.dataTransfer.types.includes(NODE_TYPE);
}

export function carriesFiles(event: DragEvent): boolean {
  return event.dataTransfer.types.includes("Files");
}

export function droppedFiles(event: DragEvent): File[] {
  return Array.from(event.dataTransfer.files);
}
