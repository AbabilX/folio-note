import type { MutableRefObject } from "react";
import { wantsLessMotion } from "../../../lib/motion/motion";
import type { MapNode } from "../../../lib/types";
import { nodeRadius, type VisibleGraph } from "../model/filter-graph";
import { pinNode, reheatLayout, unpinNode, type ForceLayout } from "../model/force-layout";
import { hitTestNode, screenToWorld, zoomAtPoint, type Camera } from "../model/viewport";

interface DragState {
  pointerId: number;
  mode: "pan" | "node";
  nodeId: number | null;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  moved: boolean;
}

export interface CanvasEventRefs {
  canvas: HTMLCanvasElement;
  graphRef: MutableRefObject<VisibleGraph>;
  layoutRef: MutableRefObject<ForceLayout>;
  cameraRef: MutableRefObject<Camera>;
  sizeRef: MutableRefObject<{ width: number; height: number; dpr: number }>;
  hoveredIdRef: MutableRefObject<number | null>;
  openNodeRef: MutableRefObject<(node: MapNode, beside: boolean) => void>;
  scheduleDraw: () => void;
  fitToView: () => void;
}

const CLICK_DRAG_THRESHOLD_PX = 5;
const WHEEL_ZOOM_SPEED = 0.0018;

export function attachCanvasEvents(refs: CanvasEventRefs): () => void {
  const { canvas, graphRef, layoutRef, cameraRef, sizeRef, hoveredIdRef, openNodeRef, scheduleDraw, fitToView } = refs;
  let drag: DragState | null = null;

  const hitAt = (clientX: number, clientY: number) => {
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    const { width, height } = sizeRef.current;
    const world = screenToWorld(sx, sy, cameraRef.current, width, height);
    const byId = new Map(graphRef.current.nodes.map((node) => [node.id, node]));
    const circles = layoutRef.current.nodes.map((item) => {
      const meta = byId.get(item.id);
      const degree = graphRef.current.degrees.get(item.id) ?? 0;
      return { id: item.id, x: item.x, y: item.y, radius: nodeRadius(degree, meta?.kind ?? "page") };
    });
    return { sx, sy, world, hitId: hitTestNode(circles, world.x, world.y, cameraRef.current.scale) };
  };

  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    event.stopPropagation();
    const rect = canvas.getBoundingClientRect();
    const factor = Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED);
    const { width, height } = sizeRef.current;
    cameraRef.current = zoomAtPoint(
      cameraRef.current,
      factor,
      event.clientX - rect.left,
      event.clientY - rect.top,
      width,
      height,
    );
    scheduleDraw();
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    const { sx, sy, hitId } = hitAt(event.clientX, event.clientY);
    canvas.setPointerCapture(event.pointerId);
    drag = {
      pointerId: event.pointerId,
      mode: hitId !== null ? "node" : "pan",
      nodeId: hitId,
      startX: sx,
      startY: sy,
      lastX: sx,
      lastY: sy,
      moved: false,
    };
    canvas.style.cursor = "grabbing";
  };

  const onPointerMove = (event: PointerEvent) => {
    const { sx, sy, world, hitId } = hitAt(event.clientX, event.clientY);
    if (!drag) {
      if (hoveredIdRef.current !== hitId) {
        hoveredIdRef.current = hitId;
        scheduleDraw();
      }
      canvas.style.cursor = hitId !== null ? "pointer" : "grab";
      return;
    }
    if (!drag.moved && Math.hypot(sx - drag.startX, sy - drag.startY) >= CLICK_DRAG_THRESHOLD_PX) {
      drag.moved = true;
    }
    if (drag.mode === "node" && drag.nodeId !== null && drag.moved) {
      pinNode(layoutRef.current, drag.nodeId, world.x, world.y);
      if (!wantsLessMotion()) reheatLayout(layoutRef.current, 0.22);
      hoveredIdRef.current = drag.nodeId;
      scheduleDraw();
    } else if (drag.mode === "pan") {
      cameraRef.current = {
        ...cameraRef.current,
        x: cameraRef.current.x - (sx - drag.lastX) / cameraRef.current.scale,
        y: cameraRef.current.y - (sy - drag.lastY) / cameraRef.current.scale,
      };
      scheduleDraw();
    }
    drag.lastX = sx;
    drag.lastY = sy;
  };

  const endDrag = (event: PointerEvent, allowClick: boolean) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const finished = drag;
    drag = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    if (finished.mode === "node" && finished.nodeId !== null) {
      unpinNode(layoutRef.current, finished.nodeId);
      if (allowClick && !finished.moved) {
        const target = graphRef.current.nodes.find((node) => node.id === finished.nodeId);
        if (target) openNodeRef.current(target, event.metaKey || event.ctrlKey || event.altKey);
      }
    }
    const { hitId } = hitAt(event.clientX, event.clientY);
    hoveredIdRef.current = hitId;
    canvas.style.cursor = hitId !== null ? "pointer" : "grab";
    scheduleDraw();
  };

  const onPointerUp = (event: PointerEvent) => endDrag(event, true);
  const onPointerCancel = (event: PointerEvent) => endDrag(event, false);
  const onPointerLeave = () => {
    if (drag || hoveredIdRef.current === null) return;
    hoveredIdRef.current = null;
    scheduleDraw();
  };
  const onDoubleClick = (event: MouseEvent) => {
    if (hitAt(event.clientX, event.clientY).hitId === null) fitToView();
  };

  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerCancel);
  canvas.addEventListener("pointerleave", onPointerLeave);
  canvas.addEventListener("dblclick", onDoubleClick);

  return () => {
    canvas.removeEventListener("wheel", onWheel);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerCancel);
    canvas.removeEventListener("pointerleave", onPointerLeave);
    canvas.removeEventListener("dblclick", onDoubleClick);
  };
}
