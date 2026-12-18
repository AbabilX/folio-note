import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { ImageAlign } from "../attachment-node/attachment-markdown";
import { draggedWidth, type ResizeSide } from "./image-size";

export function useImageResize(figureRef: RefObject<HTMLElement | null>, align: ImageAlign | null, onCommit: (width: number) => void) {
  return function startResize(event: ReactPointerEvent<HTMLElement>, side: ResizeSide) {
    const figure = figureRef.current;
    const column = figure?.parentElement;
    if (!figure || !column || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const startWidth = figure.getBoundingClientRect().width;
    const start = { startWidth, columnWidth: column.clientWidth, startX: event.clientX };
    let width = startWidth;
    let frame = 0;
    figure.classList.add("is-resizing");

    function move(moveEvent: PointerEvent) {
      width = draggedWidth({ ...start, deltaX: moveEvent.clientX - start.startX, side, align });
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        figure!.style.width = `${width}px`;
      });
    }

    function stop() {
      cancelAnimationFrame(frame);
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", stop);
      handle.removeEventListener("pointercancel", stop);
      figure!.classList.remove("is-resizing");
      if (Math.round(width) === Math.round(startWidth)) return;
      figure!.style.width = `${width}px`;
      onCommit(Math.round(width));
    }

    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", stop);
    handle.addEventListener("pointercancel", stop);
  };
}
