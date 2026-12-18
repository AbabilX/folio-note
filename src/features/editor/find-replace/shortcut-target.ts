import { usePanesStore } from "../../../stores/panes-store";

export interface TargetFacts {
  visible: boolean;
  onlyEditor: boolean;
  holdsFocus: boolean;
  focusInOtherEditor: boolean;
  inSidePane: boolean;
  sideFocused: boolean;
}

export function isShortcutTarget(facts: TargetFacts): boolean {
  if (!facts.visible) return false;
  if (facts.onlyEditor || facts.holdsFocus) return true;
  if (facts.focusInOtherEditor) return false;
  return facts.inSidePane === facts.sideFocused;
}

function isVisible(element: Element): boolean {
  return element.getClientRects().length > 0;
}

export function editorRootHandlesShortcut(root: HTMLElement | null): boolean {
  if (!root) return false;
  const visibleEditors = [...document.querySelectorAll(".page-editor")].filter(isVisible);
  const focused = document.activeElement;
  const focusedEditor = focused?.closest(".page-editor") ?? null;
  return isShortcutTarget({
    visible: isVisible(root),
    onlyEditor: visibleEditors.length === 1,
    holdsFocus: focusedEditor === root,
    focusInOtherEditor: focusedEditor !== null && focusedEditor !== root,
    inSidePane: root.closest(".sv-side") !== null,
    sideFocused: usePanesStore.getState().focused === "side",
  });
}
