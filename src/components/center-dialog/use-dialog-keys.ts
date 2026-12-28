import { useLayoutEffect, type KeyboardEvent, type RefObject } from "react";
import { stepIndex } from "./model/step-index";
import { wrapTab } from "./model/wrap-tab";

const FOCUSABLE = "button:not(:disabled), input, [tabindex='0']";

function itemsIn(dialog: HTMLElement, selector: string): HTMLElement[] {
  return Array.from(dialog.querySelectorAll<HTMLElement>(selector));
}

function moveThroughRows(event: KeyboardEvent, dialog: HTMLElement, delta: number) {
  const rows = itemsIn(dialog, "[data-dialog-row]");
  const current = rows.findIndex((row) => row.contains(document.activeElement));
  const next = rows[stepIndex(current, delta, rows.length)];
  if (!next) return;
  event.preventDefault();
  next.focus();
}

function keepFocusInside(event: KeyboardEvent, dialog: HTMLElement) {
  const controls = itemsIn(dialog, FOCUSABLE);
  const current = controls.indexOf(document.activeElement as HTMLElement);
  const target = wrapTab(current, controls.length, event.shiftKey);
  if (target === null) return;
  event.preventDefault();
  controls[target].focus();
}

export function useRestoreFocus(initialFocus?: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    initialFocus?.current?.focus();
    return () => before?.focus({ preventScroll: true });
  }, [initialFocus]);
}

export function useDialogKeys(dialogRef: RefObject<HTMLElement | null>, onClose: () => void) {
  return (event: KeyboardEvent) => {
    const dialog = dialogRef.current;
    if (!dialog || event.nativeEvent.isComposing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
    if (event.key === "ArrowDown") moveThroughRows(event, dialog, 1);
    if (event.key === "ArrowUp") moveThroughRows(event, dialog, -1);
    if (event.key === "Tab") keepFocusInside(event, dialog);
  };
}
