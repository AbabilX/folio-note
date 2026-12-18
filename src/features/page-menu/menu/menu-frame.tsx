import { useEffect, type ReactNode, type RefObject, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";

export interface MenuPoint {
  x: number;
  y: number;
}

interface MenuFrameProps {
  at: MenuPoint;
  onClose: () => void;
  children: ReactNode;
}

const MENU_WIDTH = 264;

function stop(event: SyntheticEvent) {
  event.stopPropagation();
}

function useCloseOnOutside(frameRef: RefObject<HTMLDivElement | null>, onClose: () => void) {
  useEffect(() => {
    function closeOnOutside(event: MouseEvent) {
      if (!frameRef.current?.contains(event.target as Node)) onClose();
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [frameRef, onClose]);
}

export function MenuFrame({ at, onClose, children }: MenuFrameProps) {
  const { popupRef: frameRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(at);
  useCloseOnOutside(frameRef, onClose);

  return createPortal(
    <div
      ref={frameRef}
      className="pm-menu"
      role="menu"
      style={{ ...hiddenStyle, width: MENU_WIDTH }}
      onClick={stop}
      onDoubleClick={stop}
      onMouseDown={stop}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onDragStart={stop}
    >
      {children}
    </div>,
    document.body,
  );
}
