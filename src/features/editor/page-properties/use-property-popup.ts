import { useEffect, useRef, useState } from "react";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import type { PopupKind } from "./popup-kind";

interface PopupState {
  kind: PopupKind;
  anchor: PopupAnchor;
  trigger: HTMLElement;
}

export function usePropertyPopup(locked: boolean) {
  const [popup, setPopup] = useState<PopupState | null>(null);
  const fallbackRef = useRef<HTMLButtonElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (popup || !returnTo.current) return;
    (returnTo.current.isConnected ? returnTo.current : fallbackRef.current)?.focus();
    returnTo.current = null;
  }, [popup]);

  useEffect(() => {
    if (locked) setPopup(null);
  }, [locked]);

  function open(kind: PopupKind, trigger: HTMLElement) {
    const box = trigger.getBoundingClientRect();
    setPopup({ kind, trigger, anchor: { x: box.left, y: box.top, height: box.height + 4 } });
  }

  function close(restoreFocus: boolean) {
    returnTo.current = restoreFocus ? (popup?.trigger ?? null) : null;
    setPopup(null);
  }

  const switchTo = (kind: PopupKind) => setPopup((current) => current && { ...current, kind });

  return { popup, open, close, switchTo, fallbackRef };
}
