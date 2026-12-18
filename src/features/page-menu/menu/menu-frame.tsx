import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";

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
const EDGE = 8;

function stop(event: SyntheticEvent) {
  event.stopPropagation();
}

function useCloseOnOutside(frameRef: React.RefObject<HTMLDivElement | null>, onClose: () => void) {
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
  const frameRef = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(at.y);
  useCloseOnOutside(frameRef, onClose);

  useLayoutEffect(() => {
    const height = frameRef.current?.offsetHeight ?? 0;
    setTop(Math.max(EDGE, Math.min(at.y, window.innerHeight - height - EDGE)));
  }, [at.y]);

  const left = Math.max(EDGE, Math.min(at.x, window.innerWidth - MENU_WIDTH - EDGE));

  return createPortal(
    <div
      ref={frameRef}
      className="pm-menu"
      role="menu"
      style={{ left, top, width: MENU_WIDTH }}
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
