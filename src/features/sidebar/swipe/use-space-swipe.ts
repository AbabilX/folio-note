import { useEffect, useRef, type RefObject, type WheelEvent } from "react";
import { swipeThresholdScale } from "../../settings/model/editor-style";
import { useSettingsStore } from "../../../stores/settings-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { canSwipeSpaces, followFinger, pickAxis, releaseStep, type Axis } from "./swipe-gesture";
import { useSlide } from "./use-slide";

const GESTURE_END_MS = 90;

export function useSpaceSwipe(container: RefObject<HTMLElement | null>) {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const step = useSpacesStore((state) => state.step);
  const slide = useSlide();
  const axis = useRef<Axis>("none");
  const busy = useRef(false);
  const endTimer = useRef<number | undefined>(undefined);
  const lastIndex = useRef(-1);

  const index = spaces.findIndex((space) => space.id === activeSpaceId);
  const canGoBack = index > 0;
  const canGoNext = index >= 0 && index < spaces.length - 1;

  useEffect(() => {
    if (index === -1) return;
    const before = lastIndex.current;
    lastIndex.current = index;
    if (busy.current || before === -1 || before === index) return;
    slide.enterFrom(index > before ? 1 : -1, width());
  }, [index]);

  function width() {
    return container.current?.offsetWidth ?? 240;
  }

  function finishGesture() {
    axis.current = "none";
    if (busy.current) return;
    const scale = swipeThresholdScale(useSettingsStore.getState().swipeSensitivity);
    const direction = releaseStep(slide.current(), width(), canGoBack, canGoNext, scale);
    if (direction === 0) {
      slide.settle();
      return;
    }
    busy.current = true;
    slide.leaveTo(direction, width(), () => {
      step(direction);
      slide.enterFrom(direction, width(), () => {
        busy.current = false;
      });
    });
  }

  function onWheel(event: WheelEvent) {
    window.clearTimeout(endTimer.current);
    endTimer.current = window.setTimeout(finishGesture, GESTURE_END_MS);
    if (busy.current || !canSwipeSpaces(spaces.length) || !useSettingsStore.getState().swipeEnabled) return;
    axis.current = pickAxis(axis.current, event.deltaX, event.deltaY);
    if (axis.current !== "x") return;
    slide.drag(followFinger(slide.current(), event.deltaX, canGoBack, canGoNext, width()));
  }

  return { onWheel, offset: slide.offset, animating: slide.animating };
}
