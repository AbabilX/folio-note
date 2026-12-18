import { create } from "zustand";
import { persist } from "zustand/middleware";
import { closePage, closeTab, focusTab, openTab, type PaneTab, type TabList } from "../features/split-view/model/pane-tabs";
import type { PaneName, SidePlace } from "../features/split-view/model/drop-plan";
import { moveAcross } from "../features/split-view/model/move-across";
import { promoteSide } from "../features/split-view/model/promote-side";
import { DEFAULT_RATIO } from "../features/split-view/model/ratio";
import { sideOnLeftAfter } from "../features/split-view/model/side-place";
import { dropTab, moveTab, replaceActive } from "../features/split-view/model/tab-stack";

export type PaneFocus = PaneName;

const NO_TABS: TabList = { tabs: [], activeKey: null };

interface PanesState extends TabList {
  mainTabs: TabList;
  sideOpen: boolean;
  ratio: number;
  focused: PaneFocus;
  sideOnLeft: boolean;
  openSide: (tab: PaneTab, place?: SidePlace) => void;
  closeTab: (key: string) => void;
  focusTab: (key: string) => void;
  closePage: (nodeId: number) => void;
  closeSidePage: (nodeId: number) => void;
  showMainPage: (tab: PaneTab) => void;
  addMainTab: (tab: PaneTab) => void;
  activateMainTab: (key: string) => void;
  closeMainTab: (key: string) => void;
  resetMainTabs: () => void;
  reorderTab: (pane: PaneName, key: string, index: number) => void;
  moveTabToOtherPane: (from: PaneName, key: string, index: number) => void;
  toggleSide: () => void;
  setRatio: (ratio: number) => void;
  resetRatio: () => void;
  setFocused: (pane: PaneFocus) => void;
}

function withTabs(list: TabList, sideOpen: boolean) {
  return { tabs: list.tabs, activeKey: list.activeKey, sideOpen: sideOpen && list.tabs.length > 0 };
}

function sideList(state: TabList): TabList {
  return { tabs: state.tabs, activeKey: state.activeKey };
}

export const usePanesStore = create<PanesState>()(
  persist(
    (set, get) => ({
      tabs: [],
      activeKey: null,
      mainTabs: NO_TABS,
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
        get().closeSidePage(nodeId);
        set({ mainTabs: dropTab(get().mainTabs, `page:${nodeId}`) });
      },
      closeSidePage: (nodeId) => {
        const list = closePage(get(), nodeId);
        if (list.tabs.length !== get().tabs.length) set(withTabs(list, get().sideOpen));
      },
      showMainPage: (tab) => set({ mainTabs: replaceActive(get().mainTabs, tab) }),
      addMainTab: (tab) => set({ mainTabs: openTab(get().mainTabs, tab), focused: "main" }),
      activateMainTab: (key) => set({ mainTabs: focusTab(get().mainTabs, key), focused: "main" }),
      closeMainTab: (key) => {
        const mainTabs = closeTab(get().mainTabs, key);
        if (mainTabs.tabs.length > 0 || !get().sideOpen) return set({ mainTabs });
        const promoted = promoteSide(sideList(get()));
        set({ mainTabs: promoted.main, ...withTabs(promoted.side, true), focused: "main" });
      },
      resetMainTabs: () => set({ mainTabs: NO_TABS }),
      reorderTab: (pane, key, index) => {
        if (pane === "main") return set({ mainTabs: moveTab(get().mainTabs, key, index) });
        set(moveTab(sideList(get()), key, index));
      },
      moveTabToOtherPane: (from, key, index) => {
        const moved = moveAcross({ main: get().mainTabs, side: sideList(get()) }, from, key, index);
        if (!moved) return;
        const focused = from === "main" ? "side" : "main";
        set({ mainTabs: moved.main, ...withTabs(moved.side, true), focused });
      },
      toggleSide: () => set((state) => ({ sideOpen: !state.sideOpen, focused: state.sideOpen ? "main" : "side" })),
      setRatio: (ratio) => set({ ratio }),
      resetRatio: () => set({ ratio: DEFAULT_RATIO }),
      setFocused: (focused) => set({ focused }),
    }),
    { name: "cairn-panes", partialize: (state) => ({ ratio: state.ratio }) },
  ),
);
