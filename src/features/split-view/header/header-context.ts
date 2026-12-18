import { createContext, useContext } from "react";
import type { PaneName } from "../model/drop-plan";

export interface SplitHeaderSlot {
  split: boolean;
  slot: HTMLElement | null;
}

export interface PanePlace {
  pane: PaneName;
  key: string | null;
}

export const SplitHeaderContext = createContext<SplitHeaderSlot>({ split: false, slot: null });

export const PanePlaceContext = createContext<PanePlace>({ pane: "main", key: null });

export function useSplitHeader(): SplitHeaderSlot {
  return useContext(SplitHeaderContext);
}
