import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { stepIndex } from "./model/step-index";

export function useListNavigation<T>(items: T[], onChoose: (item: T, event: KeyboardEvent) => void) {
  const [requested, setActive] = useState(0);
  const resultsRef = useRef<HTMLDivElement>(null);
  const active = Math.min(requested, Math.max(items.length - 1, 0));

  useEffect(() => {
    resultsRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [active, items]);

  function handleSearchKeys(event: KeyboardEvent) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      event.stopPropagation();
      setActive(stepIndex(active, event.key === "ArrowDown" ? 1 : -1, items.length));
    }
    if (event.key === "Enter" && items[active]) {
      event.preventDefault();
      onChoose(items[active], event);
    }
  }

  return { active, setActive, resultsRef, handleSearchKeys };
}
