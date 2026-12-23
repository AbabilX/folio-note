import type { EditorView } from "@tiptap/pm/view";
import { inlineEditKey } from "../inline-edit/editor/target-plugin";

const OPEN_POPUPS = '[role="menu"], [role="dialog"], .slash-menu, .color-palette, .bubble-link';

export function closesFindBar(view: EditorView): boolean {
  const findBar = view.dom?.closest(".page-editor")?.querySelector(".find-bar");
  if (!findBar) return false;
  findBar.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  return true;
}

export function escapeBelongsToPopup(view: EditorView): boolean {
  if (inlineEditKey.getState(view.state)) return true;
  return typeof document !== "undefined" && document.querySelector(OPEN_POPUPS) !== null;
}
