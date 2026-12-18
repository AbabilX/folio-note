const TYPING_TAGS = ["INPUT", "TEXTAREA", "SELECT"];

export function isTypingTarget(target: EventTarget | null): boolean {
  const element = target as { tagName?: string; isContentEditable?: boolean } | null;
  if (!element) return false;
  return TYPING_TAGS.includes(element.tagName ?? "") || element.isContentEditable === true;
}
