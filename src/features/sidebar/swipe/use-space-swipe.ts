import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { swipeThresholdScale } from "../../settings/model/editor-style";
import { useSettingsStore } from "../../../stores/settings-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { canSwipeSpaces, createSwipeState, endSwipeGesture, stepSwipeWheel } from "./swipe-gesture";
import { useSlide } from "./use-slide";

const GESTURE_END_MS = 80;
const FALLBACK_WIDTH = 240;

export function useSpaceSwipe(
  container: RefObject<HTMLElement | null>,
  slideRef: RefObject<HTMLDivElement | null>,
) {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const slide = useSlide(slideRef);
  const tracker = useRef(createSwipeState());
  const endTimer = useRef<number | undefined>(undefined);
  const lastIndex = useRef(-1);

  const index = spaces.findIndex((space) => space.id === activeSpaceId);
  const navRef = useRef({
    spacesLength: spaces.length,
    canGoBack: index > 0,
    canGoNext: index >= 0 && index < spaces.length - 1,
  });
  navRef.current = {
    spacesLength: spaces.length,
    canGoBack: index > 0,
    canGoNext: index >= 0 && index < spaces.length - 1,
  };

  useLayoutEffect(() => {
    if (index === -1) return;
    const before = lastIndex.current;
    lastIndex.current = index;
    if (before === -1 || before === index) return;
    if (tracker.current.lockedDirection === 0) tracker.current = createSwipeState();
    slide.enterFrom(index > before ? 1 : -1, container.current?.offsetWidth ?? FALLBACK_WIDTH);
  }, [index, container, slide]);

  useEffect(() => {
    const element = container.current;
    if (!element) return;

    function finishGesture() {
      endTimer.current = undefined;
      const ended = endSwipeGesture(tracker.current);
      tracker.current = ended.state;
      if (ended.action === "settle") slide.settle();
    }

    function handleWheel(event: WheelEvent) {
      window.clearTimeout(endTimer.current);
      endTimer.current = window.setTimeout(finishGesture, GESTURE_END_MS);
      const nav = navRef.current;
      const settings = useSettingsStore.getState();
      if (!canSwipeSpaces(nav.spacesLength) || !settings.swipeEnabled) return;

      const result = stepSwipeWheel(tracker.current, {
        deltaX: event.deltaX,
        deltaY: event.deltaY,
        now: performance.now(),
        width: element?.offsetWidth ?? FALLBACK_WIDTH,
        canGoBack: nav.canGoBack,
        canGoNext: nav.canGoNext,
        thresholdScale: swipeThresholdScale(settings.swipeSensitivity),
      });
      tracker.current = result.state;
      if (result.preventDefault) event.preventDefault();
      if (result.action === "drag") {
        slide.drag(result.state.offset);
      } else if (result.action === "commit" && result.direction !== 0) {
        useSpacesStore.getState().step(result.direction);
      }
    }

    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      element.removeEventListener("wheel", handleWheel);
      window.clearTimeout(endTimer.current);
    };
  }, [container, slide]);
}
