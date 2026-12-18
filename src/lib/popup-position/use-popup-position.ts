import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { placePopup, type PopupAnchor, type PopupSide } from "./place-popup";

interface PopupPositionOptions {
  preferred?: PopupSide;
  maxHeightLimit?: number;
}

const HIDDEN_UNTIL_PLACED: CSSProperties = { top: 0, left: 0, visibility: "hidden" };

export function usePopupPosition<T extends HTMLElement>(anchor: PopupAnchor, options: PopupPositionOptions = {}) {
  const popupRef = useRef<T>(null);
  const { x, y, width = 0, height = 0 } = anchor;
  const { preferred, maxHeightLimit } = options;

  useLayoutEffect(() => {
    const popup = popupRef.current;
    if (!popup) return;

    function place() {
      if (!popup) return;
      popup.style.maxHeight = "";
      const placement = placePopup({
        anchor: { x, y, width, height },
        popup: { width: popup.offsetWidth, height: popup.offsetHeight },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        preferred,
        maxHeightLimit,
      });
      popup.style.top = `${placement.top}px`;
      popup.style.left = `${placement.left}px`;
      popup.style.maxHeight = `${placement.maxHeight}px`;
      popup.style.visibility = "visible";
    }

    place();
    const resizeObserver = new ResizeObserver(place);
    resizeObserver.observe(popup);
    window.addEventListener("resize", place);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [x, y, width, height, preferred, maxHeightLimit]);

  return { popupRef, hiddenStyle: HIDDEN_UNTIL_PLACED };
}
