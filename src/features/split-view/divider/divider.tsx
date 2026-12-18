import type { KeyboardEvent, PointerEvent, RefObject } from "react";
import { usePanesStore } from "../../../stores/panes-store";
import { clampRatio, ratioAt } from "../model/ratio";

const KEY_STEP = 0.02;

export function Divider({ containerRef }: { containerRef: RefObject<HTMLDivElement | null> }) {
  const { setRatio, resetRatio } = usePanesStore.getState();

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    containerRef.current?.classList.add("sv-resizing");
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const container = containerRef.current;
    if (!container || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = container.getBoundingClientRect();
    const mainEdge = usePanesStore.getState().sideOnLeft ? box.right - event.clientX : event.clientX - box.left;
    setRatio(ratioAt(mainEdge, box.width));
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    containerRef.current?.classList.remove("sv-resizing");
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const keyStep = event.key === "ArrowLeft" ? -KEY_STEP : event.key === "ArrowRight" ? KEY_STEP : 0;
    if (keyStep === 0) return;
    const step = usePanesStore.getState().sideOnLeft ? -keyStep : keyStep;
    event.preventDefault();
    const width = containerRef.current?.clientWidth ?? 0;
    setRatio(clampRatio(usePanesStore.getState().ratio + step, width));
  }

  return (
    <div
      className="sv-divider"
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize panes"
      title="Drag to resize, double-click to reset"
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={resetRatio}
      onKeyDown={onKeyDown}
    />
  );
}
