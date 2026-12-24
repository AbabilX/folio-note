import { oneLineTitle } from "./blank-title";

interface PasteEvent {
  clipboardData: { getData: (type: string) => string };
  preventDefault: () => void;
}

const typeText = (text: string) => void document.execCommand("insertText", false, text);

export function pasteOnOneLine(event: PasteEvent, insert = typeText) {
  const text = event.clipboardData.getData("text/plain");
  const line = oneLineTitle(text);
  if (line === text) return;
  event.preventDefault();
  insert(line);
}
