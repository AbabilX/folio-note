import { useEffect } from "react";

type KeyPress = Pick<KeyboardEvent, "key" | "isComposing">;

export function closesOutline(event: KeyPress): boolean {
  return event.key === "Escape" && !event.isComposing;
}

export function useCloseOnEscape(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (!closesOutline(event)) return;
      if ((event.target as Element | null)?.closest?.(".ProseMirror")) event.preventDefault();
      close();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open, close]);
}
