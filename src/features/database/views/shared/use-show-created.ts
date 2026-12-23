import { useEffect, type RefObject } from "react";

export function useShowCreated(containerRef: RefObject<HTMLElement | null>, createdRowId: number | null, onShown: () => void) {
  useEffect(() => {
    if (createdRowId === null) return;
    const found = containerRef.current?.querySelector(`[data-row-id="${createdRowId}"]`);
    if (!found) return;
    found.scrollIntoView({ block: "nearest", inline: "nearest" });
    onShown();
  });
}
