import { create } from "zustand";
import { persist } from "zustand/middleware";
import { closePage, closeTab, focusTab, openTab, type PaneTab, type TabList } from "../features/split-view/model/pane-tabs";
import type { SidePlace } from "../features/split-view/model/drop-plan";
import { DEFAULT_RATIO } from "../features/split-view/model/ratio";
import { sideOnLeftAfter } from "../features/split-view/model/side-place";

export type PaneFocus = "main" | "side";

interface PanesState extends TabList {
  sideOpen: boolean;
  ratio: number;
  focused: PaneFocus;
  sideOnLeft: boolean;
  openSide: (tab: PaneTab, place?: SidePlace) => void;
  closeTab: (key: string) => void;
  focusTab: (key: string) => void;
  closePage: (nodeId: number) => void;
  toggleSide: () => void;
  setRatio: (ratio: number) => void;
  resetRatio: () => void;
  setFocused: (pane: PaneFocus) => void;
}

function withTabs(list: TabList, sideOpen: boolean) {
  return { tabs: list.tabs, activeKey: list.activeKey, sideOpen: sideOpen && list.tabs.length > 0 };
}

export const usePanesStore = create<PanesState>()(
  persist(
    (set, get) => ({
      tabs: [],
      activeKey: null,
      sideOpen: false,
      ratio: DEFAULT_RATIO,
      focused: "main",
      sideOnLeft: false,
      openSide: (tab, place = "keep") =>
        set({
          ...withTabs(openTab(get(), tab), true),
          focused: "side",
          sideOnLeft: sideOnLeftAfter(place, get()),
        }),
      closeTab: (key) => set(withTabs(closeTab(get(), key), get().sideOpen)),
      focusTab: (key) => set({ ...focusTab(get(), key), sideOpen: true, focused: "side" }),
      closePage: (nodeId) => {
        const list = closePage(get(), nodeId);
        if (list.tabs.length !== get().tabs.length) set(withTabs(list, get().sideOpen));
      },
      toggleSide: () => set((state) => ({ sideOpen: !state.sideOpen, focused: state.sideOpen ? "main" : "side" })),
      setRatio: (ratio) => set({ ratio }),
      resetRatio: () => set({ ratio: DEFAULT_RATIO }),
      setFocused: (focused) => set({ focused }),
    }),
    { name: "cairn-panes", partialize: (state) => ({ ratio: state.ratio }) },
  ),
);
