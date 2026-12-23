import { useEffect, useRef, type RefObject } from "react";

interface GridClipboard {
  copy: () => string | null;
  clear: () => void;
  paste: (text: string) => void;
}

export function useGridClipboard(gridRef: RefObject<HTMLElement | null>, clipboard: GridClipboard) {
  const latest = useRef(clipboard);
  latest.current = clipboard;

  useEffect(() => {
    const isOnGrid = () => gridRef.current !== null && document.activeElement === gridRef.current;

    function allow(event: Event) {
      if (isOnGrid()) event.preventDefault();
    }

    function take(event: Event) {
      const { clipboardData } = event as ClipboardEvent;
      const text = isOnGrid() ? latest.current.copy() : null;
      if (text === null || !clipboardData) return;
      event.preventDefault();
      event.stopPropagation();
      clipboardData.setData("text/plain", text);
      if (event.type === "cut") latest.current.clear();
    }

    function put(event: Event) {
      if (!isOnGrid()) return;
      event.preventDefault();
      event.stopPropagation();
      const text = (event as ClipboardEvent).clipboardData?.getData("text/plain");
      if (text) latest.current.paste(text);
    }

    const listeners: [string, (event: Event) => void][] = [
      ["beforecopy", allow],
      ["beforecut", allow],
      ["beforepaste", allow],
      ["copy", take],
      ["cut", take],
      ["paste", put],
    ];
    listeners.forEach(([name, listener]) => document.addEventListener(name, listener, true));
    return () => listeners.forEach(([name, listener]) => document.removeEventListener(name, listener, true));
  }, [gridRef]);
}
