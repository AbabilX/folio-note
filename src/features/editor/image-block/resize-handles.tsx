import type { PointerEvent } from "react";
import type { ResizeSide } from "./image-size";

const CORNERS: { corner: string; side: ResizeSide }[] = [
  { corner: "top-left", side: "left" },
  { corner: "top-right", side: "right" },
  { corner: "bottom-left", side: "left" },
  { corner: "bottom-right", side: "right" },
];

export function ResizeHandles({ onStart }: { onStart: (event: PointerEvent<HTMLElement>, side: ResizeSide) => void }) {
  return (
    <>
      {CORNERS.map(({ corner, side }) => (
        <button
          key={corner}
          type="button"
          tabIndex={-1}
          aria-label="Resize image"
          className={`image-handle image-handle-${corner}`}
          onMouseDown={(event) => event.preventDefault()}
          onDragStart={(event) => event.preventDefault()}
          onPointerDown={(event) => onStart(event, side)}
        />
      ))}
    </>
  );
}
