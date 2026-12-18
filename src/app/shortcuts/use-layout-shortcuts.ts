import { useEffect } from "react";
import { useLayoutStore } from "../../stores/layout-store";
import { layoutShortcut } from "./layout-shortcut";

export function useLayoutShortcuts() {
  const toggle = useLayoutStore((state) => state.toggle);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const side = layoutShortcut(event);
      if (!side) return;
      event.preventDefault();
      event.stopPropagation();
      toggle(side);
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [toggle]);
}
