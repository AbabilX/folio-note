import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { clampToLimits, stepWidth, type PanelSide, type WidthLimits } from "./panel-limits";
import "./resize-handle.css";

interface ResizeHandleProps {
  side: PanelSide;
  width: number;
  limits: WidthLimits;
  label: string;
  onChange: (width: number) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
  onReset: () => void;
}

interface DragStart {
  pointerX: number;
  width: number;
}

export function ResizeHandle({ side, width, limits, label, onChange, onDragStart, onDragEnd, onReset }: ResizeHandleProps) {
  const growsToTheRight = side === "left";
  const drag = useRef<DragStart | null>(null);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { pointerX: event.clientX, width };
    onDragStart();
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start) return;
    const moved = event.clientX - start.pointerX;
    onChange(clampToLimits(start.width + (growsToTheRight ? moved : -moved), limits));
  }

  function onPointerUp() {
    if (!drag.current) return;
    drag.current = null;
    onDragEnd();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const towardsRight = event.key === "ArrowRight";
    onChange(stepWidth(width, towardsRight === growsToTheRight ? 1 : -1, limits));
  }

  return (
    <div
      className={`resize-handle resize-handle-${side}`}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuenow={width}
      aria-valuemin={limits.min}
      aria-valuemax={limits.max}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onReset}
      onKeyDown={onKeyDown}
    />
  );
}
