import { useEffect, useRef, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";

export interface MenuPoint {
  x: number;
  y: number;
}

interface PopupMenuProps {
  at: MenuPoint;
  onClose: () => void;
  children: ReactNode;
}

const MENU_WIDTH = 220;

function stop(event: SyntheticEvent) {
  event.stopPropagation();
}

export function PopupMenu({ at, onClose, children }: PopupMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);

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

  const left = Math.min(at.x, window.innerWidth - MENU_WIDTH - 8);
  const top = Math.max(8, Math.min(at.y, window.innerHeight - 240));

  return createPortal(
    <div
      ref={menuRef}
      className="sb-menu"
      style={{ left, top, width: MENU_WIDTH }}
      onClick={stop}
      onDoubleClick={stop}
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
