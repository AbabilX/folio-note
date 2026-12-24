import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { draggedPosition, hiddenHeight, repositionKey } from "./model/reposition";

export function useReposition(savedY: number, onSave: (y: number) => void) {
  const [draft, setDraft] = useState<number | null>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ startY: number; position: number; hidden: number } | null>(null);
  const position = draft ?? savedY;

  const cancel = () => setDraft(null);
  const save = () => {
    if (draft !== null) onSave(draft);
    cancel();
  };

  function startDrag(event: PointerEvent<HTMLElement>) {
    const image = imageRef.current;
    if (!image || event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    const picture = { width: image.naturalWidth, height: image.naturalHeight };
    const frame = { width: image.clientWidth, height: image.clientHeight };
    drag.current = { startY: event.clientY, position, hidden: hiddenHeight(picture, frame) };
  }

  function moveDrag(event: PointerEvent) {
    const start = drag.current;
    if (start) setDraft(draggedPosition(start.position, event.clientY - start.startY, start.hidden));
  }

  const endDrag = () => {
    drag.current = null;
  };

  function onKeyDown(event: KeyboardEvent) {
    const onButton = (event.target as HTMLElement).tagName === "BUTTON";
    if (draft === null || (event.key === "Enter" && onButton)) return;
    const action = repositionKey(event.key, draft, event.shiftKey);
    if (!action) return;
    event.preventDefault();
    event.stopPropagation();
    if (action.type === "move") setDraft(action.y);
    else if (action.type === "save") save();
    else cancel();
  }

  return {
    active: draft !== null,
    position,
    imageRef,
    start: () => setDraft(savedY),
    save,
    cancel,
    onKeyDown,
    surfaceProps: { onPointerDown: startDrag, onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag },
  };
}
