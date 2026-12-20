import { useEffect } from "react";
import { isEscapeWithLostFocus } from "./model/lost-focus-escape";

export function useEscapeWithLostFocus(onClose: () => void) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (isEscapeWithLostFocus(event.key, document.activeElement, document.body)) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
}
