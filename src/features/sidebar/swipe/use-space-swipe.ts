import { useRef, useState, type WheelEvent } from "react";
import type { Space } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { emptySwipe, readSwipe } from "./swipe-gesture";

export type SlideDirection = "none" | "left" | "right";

export function useSpaceSwipe(spaces: Space[], activeSpaceId: number | null) {
  const swipe = useRef(emptySwipe());
  const step = useSpacesStore((state) => state.step);
  const [shownSpaceId, setShownSpaceId] = useState(activeSpaceId);
  const [slide, setSlide] = useState<SlideDirection>("none");

  if (shownSpaceId !== activeSpaceId) {
    const before = spaces.findIndex((space) => space.id === shownSpaceId);
    const after = spaces.findIndex((space) => space.id === activeSpaceId);
    setShownSpaceId(activeSpaceId);
    setSlide(before === -1 ? "none" : after > before ? "left" : "right");
  }

  function onWheel(event: WheelEvent) {
    const result = readSwipe(swipe.current, {
      deltaX: event.deltaX,
      deltaY: event.deltaY,
      time: event.timeStamp,
    });
    swipe.current = result.state;
    if (result.step !== 0) step(result.step);
  }

  return { onWheel, slide };
}
