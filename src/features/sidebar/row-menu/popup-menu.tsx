import { useEffect, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import type { PopupSide } from "../../../lib/popup-position/place-popup";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";

export interface MenuPoint {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

interface PopupMenuProps {
  at: MenuPoint;
  onClose: () => void;
  preferred?: PopupSide;
  children: ReactNode;
}

const MENU_WIDTH = 220;

function stop(event: SyntheticEvent) {
  event.stopPropagation();
}

export function PopupMenu({ at, onClose, preferred, children }: PopupMenuProps) {
  const { popupRef: menuRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(at, { preferred });

  useEffect(() => {
    function closeOnOutside(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) onClose();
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
  }, [onClose]);

  return createPortal(
    <div
      ref={menuRef}
      className="sb-menu"
      style={{ ...hiddenStyle, width: MENU_WIDTH }}
      onClick={stop}
      onDoubleClick={stop}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onDragStart={stop}
    >
      <div className="sb-menu-list">{children}</div>
    </div>,
    document.body,
  );
}

interface MenuItemProps {
  label: string;
  danger?: boolean;
  onPick: () => void;
}

export function MenuItem({ label, danger, onPick }: MenuItemProps) {
  return (
    <button className={`sb-menu-item${danger ? " sb-menu-danger" : ""}`} onClick={onPick}>
      {label}
    </button>
  );
}
