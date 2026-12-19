import { useEffect, useMemo, useRef, type RefObject } from "react";
import { wantsLessMotion } from "../../../lib/motion/motion";

const SLIDE_MS = 150;
const MAX_ENTER_OFFSET = 72;
const ENTER_WIDTH_RATIO = 0.3;
const ENTER_OPACITY = "0.2";
const ANIMATING_CLASS = "sb-slide-animating";

function resetStyles(element: HTMLElement) {
  element.classList.remove(ANIMATING_CLASS);
  element.style.transform = "";
  element.style.opacity = "";
}

export function useSlide(slideRef: RefObject<HTMLDivElement | null>) {
  const timerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return useMemo(() => {
    function clearTimer() {
      window.clearTimeout(timerRef.current);
      timerRef.current = undefined;
    }

    function scheduleReset(element: HTMLElement) {
      timerRef.current = window.setTimeout(() => {
        timerRef.current = undefined;
        resetStyles(element);
      }, SLIDE_MS);
    }

    return {
      drag: (value: number) => {
        clearTimer();
        const element = slideRef.current;
        if (!element) return;
        element.classList.remove(ANIMATING_CLASS);
        element.style.opacity = "";
        element.style.transform = `translateX(${value}px)`;
      },
      settle: () => {
        clearTimer();
        const element = slideRef.current;
        if (!element) return;
        if (wantsLessMotion()) {
          resetStyles(element);
          return;
        }
        element.classList.add(ANIMATING_CLASS);
        element.style.transform = "translateX(0px)";
        element.style.opacity = "1";
        scheduleReset(element);
      },
      enterFrom: (direction: 1 | -1, width: number) => {
        clearTimer();
        const element = slideRef.current;
        if (!element) return;
        if (wantsLessMotion()) {
          resetStyles(element);
          return;
        }
        const distance = Math.round(Math.min(MAX_ENTER_OFFSET, width * ENTER_WIDTH_RATIO));
        element.classList.remove(ANIMATING_CLASS);
        element.style.transform = `translateX(${direction * distance}px)`;
        element.style.opacity = ENTER_OPACITY;
        void element.getBoundingClientRect();
        element.classList.add(ANIMATING_CLASS);
        element.style.transform = "translateX(0px)";
        element.style.opacity = "1";
        scheduleReset(element);
      },
    };
  }, [slideRef]);
}
