import { useEffect } from "react";

interface EscapeEvent {
  key: string;
  preventDefault: () => void;
  stopPropagation: () => void;
}

export function closeOnEscape(event: EscapeEvent, onClose: () => void): boolean {
  if (event.key !== "Escape") return false;
  event.preventDefault();
  event.stopPropagation();
  onClose();
  return true;
}

export function useEscapeToClose(onClose: () => void) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => closeOnEscape(event, onClose);
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [onClose]);
}
