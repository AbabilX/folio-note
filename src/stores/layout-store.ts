import { create } from "zustand";
import { persist } from "zustand/middleware";
import { LIMITS, sanitizeWidth, type PanelSide } from "../app/resize/panel-limits";

export type Side = PanelSide;

interface LayoutState {
  leftOpen: boolean;
  rightOpen: boolean;
  leftWidth: number;
  rightWidth: number;
  toggle: (side: Side) => void;
  setWidth: (side: Side, width: number) => void;
}

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      leftOpen: true,
      rightOpen: false,
      leftWidth: LIMITS.left.initial,
      rightWidth: LIMITS.right.initial,
      toggle: (side) =>
        set((state) =>
          side === "left" ? { leftOpen: !state.leftOpen } : { rightOpen: !state.rightOpen },
        ),
      setWidth: (side, width) =>
        set(side === "left" ? { leftWidth: sanitizeWidth("left", width) } : { rightWidth: sanitizeWidth("right", width) }),
    }),
    {
      name: "cairn-layout",
      merge: (saved, current) => {
        const stored = (saved ?? {}) as Partial<LayoutState>;
        return {
          ...current,
          ...stored,
          leftWidth: sanitizeWidth("left", stored.leftWidth),
          rightWidth: sanitizeWidth("right", stored.rightWidth),
        };
      },
    },
  ),
);
