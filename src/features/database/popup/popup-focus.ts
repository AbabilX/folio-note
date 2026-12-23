import { useEffect, useState, type RefObject } from "react";

const CONTROLS = "button:not(:disabled):not([tabindex='-1']), input:not([aria-hidden]), select, textarea, [tabindex='0']:not(button)";
const WALKING_KEYS = ["Tab", "ArrowDown", "ArrowUp"];

export function controlsIn(popup: HTMLElement): HTMLElement[] {
  return Array.from(popup.querySelectorAll<HTMLElement>(CONTROLS));
}

const isFocusLost = () => !document.activeElement || document.activeElement === document.body;

function focusFirst(popup: HTMLElement) {
  const first = popup.querySelector<HTMLElement>("[data-autofocus]") ?? controlsIn(popup)[0] ?? popup;
  first.focus({ preventScroll: true });
}

export function usePopupFocus(popupRef: RefObject<HTMLElement | null>, page?: string) {
  const [before] = useState(() => document.activeElement as HTMLElement | null);

  useEffect(() => {
    const popup = popupRef.current;
    if (popup && !popup.contains(document.activeElement)) focusFirst(popup);
  }, [popupRef, page]);

  useEffect(() => {
    function comeBack(event: KeyboardEvent) {
      if (!popupRef.current || !isFocusLost() || !WALKING_KEYS.includes(event.key)) return;
      event.preventDefault();
      focusFirst(popupRef.current);
    }
    document.addEventListener("keydown", comeBack);
    return () => {
      document.removeEventListener("keydown", comeBack);
      if (isFocusLost()) before?.focus({ preventScroll: true });
    };
  }, [popupRef, before]);
}
