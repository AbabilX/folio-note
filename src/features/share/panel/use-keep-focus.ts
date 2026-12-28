import { useEffect, useRef } from "react";

/** When a step of a dialog takes the focused button away, the next one gets the focus, so the keyboard stays in the dialog. */
export function useKeepFocus(step: string) {
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const dialog = bodyRef.current?.closest(".cd-panel");
    if (!dialog || dialog.contains(document.activeElement)) return;
    const next = bodyRef.current?.querySelector<HTMLElement>("button:not(:disabled)") ?? dialog.querySelector<HTMLElement>("button");
    next?.focus();
  }, [step]);

  return bodyRef;
}
