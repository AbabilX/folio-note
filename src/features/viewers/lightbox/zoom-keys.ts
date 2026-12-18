export type ZoomAction = "in" | "out" | "fit";

interface KeyLike {
  key: string;
  target?: { tagName?: string; isContentEditable?: boolean } | null;
}

const ACTIONS: Record<string, ZoomAction> = { "+": "in", "=": "in", "-": "out", "_": "out", "0": "fit" };

function isTypingField(target: KeyLike["target"]): boolean {
  if (!target) return false;
  return target.isContentEditable === true || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName ?? "");
}

export function zoomKeyAction(event: KeyLike): ZoomAction | null {
  if (isTypingField(event.target)) return null;
  return ACTIONS[event.key] ?? null;
}
