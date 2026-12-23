import { useEffect, useRef, type RefObject } from "react";

export function useCloseOutside(popupRef: RefObject<HTMLElement | null>, onClose: () => void, owner: Element | null) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    function closeOnPress(event: MouseEvent) {
      const target = event.target as Node;
      if (!popupRef.current?.contains(target) && !owner?.contains(target)) closeRef.current();
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.isComposing) closeRef.current();
    }
    document.addEventListener("mousedown", closeOnPress);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnPress);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [popupRef, owner]);
}
