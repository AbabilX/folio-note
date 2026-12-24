import { useRef, useState } from "react";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";

export function useCoverPicker() {
  const [anchor, setAnchor] = useState<PopupAnchor | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const open = (opener: HTMLElement) => {
    const { left, top, height } = opener.getBoundingClientRect();
    openerRef.current = opener;
    setAnchor({ x: left, y: top, height });
  };

  const close = (restoreFocus: boolean) => {
    setAnchor(null);
    if (restoreFocus) openerRef.current?.focus();
  };

  return { anchor, open, close };
}
