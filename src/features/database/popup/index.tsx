import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode, type SyntheticEvent } from "react";
import { createPortal } from "react-dom";
import { stepIndex } from "../../../components/center-dialog/model/step-index";
import { wrapTab } from "../../../components/center-dialog/model/wrap-tab";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { controlsIn, usePopupFocus } from "./popup-focus";
import { useCloseOutside } from "./use-close-outside";
import "../../page-menu/page-menu.css";
import "../../editor/page-properties/page-properties.css";
import "../controls.css";
import "./popup.css";

interface PanelProps {
  label: string;
  width?: number;
  page?: string;
  onClose: () => void;
  onTab?: (backwards: boolean) => void;
  children: ReactNode;
}

interface DatabasePopupProps extends PanelProps {
  at?: PopupAnchor;
}

const GAP = 4;

function stop(event: SyntheticEvent) {
  event.stopPropagation();
}

interface PlacedPanelProps extends PanelProps {
  anchor: PopupAnchor;
  owner: Element | null;
}

export function PopupPanel({ label, width = 264, page, anchor, owner, onClose, onTab, children }: PlacedPanelProps) {
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor);
  usePopupFocus(popupRef, page);
  useCloseOutside(popupRef, onClose, owner);

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    event.stopPropagation();
    if (event.nativeEvent.isComposing || event.defaultPrevented) return;
    if (event.key === "Escape") return onClose();
    if (event.key === "Tab" && onTab) {
      event.preventDefault();
      return onTab(event.shiftKey);
    }
    const controls = controlsIn(event.currentTarget);
    const current = controls.indexOf(document.activeElement as HTMLElement);
    const onButton = (event.target as HTMLElement).tagName === "BUTTON";
    let next: number | null = null;
    if (event.key === "Tab") next = wrapTab(current, controls.length, event.shiftKey);
    if (onButton && event.key === "ArrowDown") next = stepIndex(current, 1, controls.length);
    if (onButton && event.key === "ArrowUp") next = stepIndex(current, -1, controls.length);
    if (next === null) return;
    event.preventDefault();
    controls[next]?.focus();
  }

  return createPortal(
    <div
      ref={popupRef}
      className="pm-menu db-popup"
      role="dialog"
      aria-label={label}
      tabIndex={-1}
      style={{ ...hiddenStyle, width: `min(${width}px, calc(100vw - 16px))` }}
      onKeyDown={handleKeys}
      onClick={stop}
      onDoubleClick={stop}
      onMouseDown={stop}
      onContextMenu={stop}
      onFocus={stop}
      onDragStart={stop}
    >
      <div className="pm-list db-popup-body">{children}</div>
    </div>,
    document.body,
  );
}

export function DatabasePopup({ at, ...panel }: DatabasePopupProps) {
  const markerRef = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<Pick<PlacedPanelProps, "anchor" | "owner"> | null>(at ? { anchor: at, owner: null } : null);

  useLayoutEffect(() => {
    const owner = markerRef.current?.parentElement;
    const box = owner?.getBoundingClientRect();
    if (owner && box) setPlace({ owner, anchor: { x: box.left, y: box.top - GAP, height: box.height + GAP * 2 } });
  }, []);

  if (!place) return <span ref={markerRef} hidden />;
  return <PopupPanel {...panel} {...place} />;
}
