import { useEffect, useRef, type KeyboardEvent, type ReactNode } from "react";
import { stepIndex } from "../../../components/center-dialog/model/step-index";
import { wrapTab } from "../../../components/center-dialog/model/wrap-tab";
import type { PopupAnchor } from "../../../lib/popup-position/place-popup";
import { MenuFrame } from "../../page-menu/menu/menu-frame";

interface PropertyPopupProps {
  anchor: PopupAnchor;
  label: string;
  onClose: (restoreFocus: boolean) => void;
  children: ReactNode;
}

function controlsIn(popup: HTMLElement): HTMLElement[] {
  return Array.from(popup.querySelectorAll<HTMLElement>("button, input:not([aria-hidden])"));
}

function focusBackInside(controls: HTMLElement[], next: number) {
  setTimeout(() => {
    if (!controls.includes(document.activeElement as HTMLElement)) controls[next]?.focus();
  });
}

export function PropertyPopup({ anchor, label, onClose, children }: PropertyPopupProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;
    (content.querySelector<HTMLElement>("[data-autofocus]") ?? controlsIn(content)[0])?.focus();
  }, []);

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.nativeEvent.isComposing || event.defaultPrevented) return;
    const controls = controlsIn(event.currentTarget);
    const current = controls.indexOf(document.activeElement as HTMLElement);
    let next: number | null = null;
    if (event.key === "Tab") next = wrapTab(current, controls.length, event.shiftKey);
    if (next !== null && (event.target as HTMLInputElement).type === "date") {
      focusBackInside(controls, next);
      return;
    }
    const onButton = (event.target as HTMLElement).tagName === "BUTTON";
    if (onButton && event.key === "ArrowDown") next = stepIndex(current, 1, controls.length);
    if (onButton && event.key === "ArrowUp") next = stepIndex(current, -1, controls.length);
    if (next !== null) {
      event.preventDefault();
      controls[next]?.focus();
    }
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose(true);
    }
  }

  return (
    <MenuFrame at={anchor} onClose={() => onClose(false)}>
      <div ref={contentRef} className="prop-popup pm-list" aria-label={label} onKeyDown={handleKeys}>
        <div className="pm-heading">{label}</div>
        {children}
      </div>
    </MenuFrame>
  );
}
