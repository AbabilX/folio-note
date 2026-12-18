import { useEffect } from "react";
import { usePresence } from "../../lib/motion/use-presence";

function moveFocusToEditor() {
  const panel = document.querySelector(".app-side-right");
  const active = document.activeElement;
  if (!panel || !(active instanceof HTMLElement) || !panel.contains(active)) return;
  active.blur();
  const editor = document.querySelector<HTMLElement>(".sv-main .ProseMirror");
  editor?.focus({ preventScroll: true });
}

export function useRightPanel(open: boolean) {
  const { shown } = usePresence(open);

  useEffect(() => {
    if (!open) moveFocusToEditor();
  }, [open]);

  return { reserved: shown };
}
