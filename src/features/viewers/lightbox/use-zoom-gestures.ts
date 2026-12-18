import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import type { ImageZoom } from "./use-image-zoom";

const WHEEL_SPEED = 0.01;

interface GestureLike extends Event {
  scale: number;
}

function pointInside(element: HTMLElement, clientX: number, clientY: number) {
  const box = element.getBoundingClientRect();
  return { x: clientX - (box.left + box.width / 2), y: clientY - (box.top + box.height / 2) };
}

export function useZoomGestures(stageRef: RefObject<HTMLElement | null>, zoom: ImageZoom) {
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const drag = useRef<{ startX: number; startY: number; viewX: number; viewY: number } | null>(null);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let gestureScale = 1;
    let pinching = false;

    function handleWheel(event: WheelEvent) {
      event.preventDefault();
      const current = zoomRef.current;
      if (pinching) return;
      if (event.ctrlKey || event.metaKey) {
        current.zoomBy(Math.exp(-event.deltaY * WHEEL_SPEED), pointInside(stage!, event.clientX, event.clientY));
      } else if (current.view.scale > 1) {
        current.panTo(current.view.x - event.deltaX, current.view.y - event.deltaY);
      }
    }

    function handleGestureStart(event: Event) {
      event.preventDefault();
      gestureScale = 1;
      pinching = true;
    }

    function handleGestureEnd() {
      pinching = false;
    }

    function handleGestureChange(event: Event) {
      event.preventDefault();
      const scale = (event as GestureLike).scale;
      zoomRef.current.zoomBy(scale / gestureScale);
      gestureScale = scale;
    }

    stage.addEventListener("wheel", handleWheel, { passive: false });
    stage.addEventListener("gesturestart", handleGestureStart);
    stage.addEventListener("gesturechange", handleGestureChange);
    stage.addEventListener("gestureend", handleGestureEnd);
    return () => {
      stage.removeEventListener("wheel", handleWheel);
      stage.removeEventListener("gesturestart", handleGestureStart);
      stage.removeEventListener("gesturechange", handleGestureChange);
      stage.removeEventListener("gestureend", handleGestureEnd);
    };
  }, [stageRef]);

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.button !== 0 || zoom.view.scale <= 1) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startY: event.clientY, viewX: zoom.view.x, viewY: zoom.view.y };
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const start = drag.current;
    if (start) zoom.panTo(start.viewX + event.clientX - start.startX, start.viewY + event.clientY - start.startY);
  }

  function onPointerUp() {
    drag.current = null;
  }

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp };
}
