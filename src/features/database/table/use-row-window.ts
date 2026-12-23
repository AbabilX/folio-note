import { useEffect, useState, type RefObject } from "react";
import { visibleWindow } from "../model/visible-window";

const WINDOW_ABOVE = 100;
const OVERSCAN = 8;
const FIRST_GUESS = 900;

export function useRowWindow(scrollerRef: RefObject<HTMLElement | null>, rowCount: number, rowHeight: number) {
  const [view, setView] = useState({ topRow: 0, height: FIRST_GUESS });
  const isWindowed = rowCount > WINDOW_ABOVE;

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !isWindowed) return;
    function measure() {
      if (!scroller) return;
      const next = { topRow: Math.floor(scroller.scrollTop / rowHeight), height: scroller.clientHeight };
      setView((now) => (now.topRow === next.topRow && now.height === next.height ? now : next));
    }
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(scroller);
    scroller.addEventListener("scroll", measure, { passive: true });
    return () => {
      sizes.disconnect();
      scroller.removeEventListener("scroll", measure);
    };
  }, [scrollerRef, isWindowed, rowHeight]);

  if (!isWindowed) return { first: 0, last: rowCount - 1, before: 0, after: 0, isWindowed };
  const { first, last } = visibleWindow({ scrollTop: view.topRow * rowHeight, viewportHeight: view.height, rowHeight, rowCount, overscan: OVERSCAN });
  return { first, last, before: first * rowHeight, after: (rowCount - 1 - last) * rowHeight, isWindowed };
}
