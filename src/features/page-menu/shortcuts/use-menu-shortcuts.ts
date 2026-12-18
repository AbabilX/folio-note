import { useEffect } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { runAction } from "../actions/run-action";
import { menuShortcut } from "../model/menu-shortcut";

export function useMenuShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const shortcut = menuShortcut(event);
      if (!shortcut) return;
      const tree = useTreeStore.getState();
      const node = tree.nodes.find((item) => item.id === tree.selectedId);
      if (!node) return;
      event.preventDefault();
      event.stopPropagation();
      runAction(shortcut, node);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);
}
