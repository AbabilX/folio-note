import { useEffect } from "react";

type KeyPress = Pick<KeyboardEvent, "key" | "defaultPrevented">;

export function closesOutline(event: KeyPress): boolean {
  return event.key === "Escape" && !event.defaultPrevented;
}

export function useCloseOnEscape(open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (closesOutline(event)) close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, close]);
}
