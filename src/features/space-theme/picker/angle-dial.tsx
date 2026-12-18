import { useRef, type KeyboardEvent, type PointerEvent } from "react";

const KEY_STEP = 1 / 36;

function wrap(value: number) {
  return ((value % 1) + 1) % 1;
}

export function AngleDial({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  const dialRef = useRef<HTMLSpanElement>(null);
  const draggingRef = useRef(false);

  function angleFrom(event: PointerEvent) {
    const box = dialRef.current!.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2);
    const y = event.clientY - (box.top + box.height / 2);
    return wrap(Math.atan2(x, -y) / (2 * Math.PI));
  }

  function onKeyDown(event: KeyboardEvent) {
    const step = event.key === "ArrowRight" || event.key === "ArrowUp" ? KEY_STEP : event.key === "ArrowLeft" || event.key === "ArrowDown" ? -KEY_STEP : 0;
    if (!step) return;
    event.preventDefault();
    onChange(Math.round(wrap(value + step) * 1000) / 1000);
  }

  return (
    <span className="tp-angle">
      <span className="tp-label">Angle</span>
      <span
        ref={dialRef}
        className="tp-dial"
        role="slider"
        tabIndex={0}
        aria-label="Gradient angle"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(value * 360)}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          draggingRef.current = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          onChange(angleFrom(event));
        }}
        onPointerMove={(event) => draggingRef.current && onChange(angleFrom(event))}
        onPointerUp={() => (draggingRef.current = false)}
      >
        <span className="tp-dial-hand" style={{ transform: `rotate(${value * 360}deg)` }} />
      </span>
    </span>
  );
}
