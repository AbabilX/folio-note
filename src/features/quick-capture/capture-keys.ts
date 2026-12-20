export type CaptureKeyAction = "save" | "close" | "none";

interface CaptureKeyEvent {
  key: string;
  code: string;
  keyCode: number;
  metaKey: boolean;
  ctrlKey: boolean;
  shiftKey: boolean;
  isComposing: boolean;
}

interface CaptureInputEvent {
  inputType: string;
  isComposing: boolean;
}

const ENTER_KEY_CODE = 13;
const COMPOSING_KEY_CODE = 229;
const LINE_BREAKS = ["insertLineBreak", "insertParagraph"];

function isEnter(event: CaptureKeyEvent): boolean {
  return event.key === "Enter" || event.code === "Enter" || event.code === "NumpadEnter" || event.keyCode === ENTER_KEY_CODE;
}

function isComposing(event: CaptureKeyEvent): boolean {
  if (event.keyCode === COMPOSING_KEY_CODE) return true;
  return event.isComposing && event.keyCode !== ENTER_KEY_CODE;
}

export function captureKeyAction(event: CaptureKeyEvent): CaptureKeyAction {
  if (isComposing(event)) return "none";
  if (event.key === "Escape") return "close";
  if (!isEnter(event)) return "none";
  const forced = event.metaKey || event.ctrlKey;
  return event.shiftKey && !forced ? "none" : "save";
}

export function inputAction(event: CaptureInputEvent, shiftHeld: boolean): CaptureKeyAction {
  if (event.isComposing || !LINE_BREAKS.includes(event.inputType)) return "none";
  return shiftHeld ? "none" : "save";
}

export function isCaptureWindowRequested(search: string): boolean {
  return new URLSearchParams(search).get("capture") === "1";
}
