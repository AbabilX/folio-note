import { useEffect, useState } from "react";
import { useAgentStore } from "../../stores/agent-store";
import { useLayoutStore } from "../../stores/layout-store";
import { LIMITS, dragLimits, resolveWidths, type PanelSide } from "./panel-limits";
import { useWindowWidth } from "./use-window-width";

export function usePanelWidths() {
  const { leftOpen, rightOpen, leftWidth, rightWidth, setWidth } = useLayoutStore();
  const wide = useAgentStore((state) => state.wide);
  const windowWidth = useWindowWidth();
  const [resizing, setResizing] = useState(false);

  useEffect(() => {
    document.body.classList.toggle("is-resizing", resizing);
    return () => document.body.classList.remove("is-resizing");
  }, [resizing]);

  const widths = resolveWidths({ leftWidth, rightWidth, leftOpen, rightOpen, wide, windowWidth });
  const state = { left: widths.left, right: widths.right, leftOpen, rightOpen, windowWidth };

  function startDrag(side: PanelSide) {
    if (side === "right" && wide) {
      setWidth("right", widths.right);
      useAgentStore.setState({ wide: false });
    }
    setResizing(true);
  }

  function reset(side: PanelSide) {
    if (side === "right") useAgentStore.setState({ wide: false });
    setWidth(side, LIMITS[side].initial);
  }

  return {
    widths,
    resizing,
    limitsFor: (side: PanelSide) => dragLimits(side, state),
    change: setWidth,
    startDrag,
    endDrag: () => setResizing(false),
    reset,
  };
}
