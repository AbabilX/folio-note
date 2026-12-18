import { useEffect, useRef, useState } from "react";
import { isShown, nextPeek, type PeekEvent, type PeekPhase } from "./peek-state";

export function useSidebarPeek(sidebarOpen: boolean) {
  const [phase, setPhase] = useState<PeekPhase>("hidden");
  const phaseRef = useRef<PeekPhase>("hidden");
  const timerRef = useRef<number | undefined>(undefined);

  function send(event: PeekEvent) {
    window.clearTimeout(timerRef.current);
    const step = nextPeek(phaseRef.current, event);
    phaseRef.current = step.phase;
    setPhase(step.phase);
    if (step.waitMs !== undefined) timerRef.current = window.setTimeout(() => send("timer"), step.waitMs);
  }

  useEffect(() => {
    if (sidebarOpen) send("pin");
  }, [sidebarOpen]);

  const shown = !sidebarOpen && isShown(phase);

  useEffect(() => {
    if (!shown) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") send("escape");
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [shown]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return {
    shown,
    edgeProps: { onMouseEnter: () => send("enter-edge"), onMouseLeave: () => send("leave-edge") },
    sideProps: { onMouseEnter: () => send("enter-sidebar"), onMouseLeave: () => send("leave-sidebar") },
  };
}
