import { useContext } from "react";
import { usePanesStore } from "../../../stores/panes-store";
import { headerTarget, ownsHeader } from "../model/header-target";
import { PanePlaceContext, SplitHeaderContext } from "./header-context";

export type HeaderPlacement = { kind: "inline" } | { kind: "shared"; slot: HTMLElement } | { kind: "hidden" };

export function useHeaderPlacement(): HeaderPlacement {
  const { split, slot } = useContext(SplitHeaderContext);
  const place = useContext(PanePlaceContext);
  const focused = usePanesStore((state) => state.focused);
  const sideActiveKey = usePanesStore((state) => state.activeKey);
  if (!split) return { kind: "inline" };
  const target = headerTarget({ split, focused, sideActiveKey });
  if (!slot || !ownsHeader(target, place.pane, place.key)) return { kind: "hidden" };
  return { kind: "shared", slot };
}
