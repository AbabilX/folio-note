const STORED_BLANK_TITLE = "Untitled";

export function shownTitle(stored: string | undefined): string {
  if (!stored || stored === STORED_BLANK_TITLE) return "";
  return stored;
}

export function shouldFocusTitle(title: string, locked: boolean, typingElsewhere: boolean): boolean {
  return title === "" && !locked && !typingElsewhere;
}

export function isTypingInAField(element: Element | null): boolean {
  if (!element) return false;
  return element.matches("input, textarea, select, [contenteditable='true']");
}
