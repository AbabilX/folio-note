import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Side } from "../app/shortcuts/layout-shortcut";

interface LayoutState {
  leftOpen: boolean;
  rightOpen: boolean;
  toggle: (side: Side) => void;
}

export const useLayoutStore = create<LayoutState>()(
  persist(
    (set) => ({
      leftOpen: true,
      rightOpen: false,
      toggle: (side) =>
        set((state) =>
          side === "left" ? { leftOpen: !state.leftOpen } : { rightOpen: !state.rightOpen },
        ),
    }),
    { name: "cairn-layout" },
  ),
);
