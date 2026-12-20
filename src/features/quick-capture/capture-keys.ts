export type CaptureKeyAction = "save" | "close" | "none";

interface CaptureKeyEvent {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  isComposing: boolean;
}

export function captureKeyAction(event: CaptureKeyEvent): CaptureKeyAction {
  if (event.isComposing) return "none";
  if (event.key === "Escape") return "close";
  if (event.key !== "Enter") return "none";
  const forced = event.metaKey || event.ctrlKey;
  return event.shiftKey && !forced ? "none" : "save";
}

export function isCaptureWindowRequested(search: string): boolean {
  return new URLSearchParams(search).get("capture") === "1";
}
