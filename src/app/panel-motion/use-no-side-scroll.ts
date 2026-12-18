import { useEffect } from "react";

const LAYOUT_BOXES = ".app, .app-side, .app-main, .app-center, .sv, .sv-pane, .sv-main-body, .sv-main-scroll, .page-editor";

function resetSideScroll(event: Event) {
  const target = event.target;
  if (!(target instanceof HTMLElement) || target.scrollLeft === 0) return;
  if (target.matches(LAYOUT_BOXES)) target.scrollLeft = 0;
}

export function useNoSideScroll() {
  useEffect(() => {
    document.addEventListener("scroll", resetSideScroll, true);
    return () => document.removeEventListener("scroll", resetSideScroll, true);
  }, []);
}
