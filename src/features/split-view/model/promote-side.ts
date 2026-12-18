import { activeTab, tabKey, type PaneTab, type TabList } from "./pane-tabs";

export interface PromotedPanes {
  main: TabList;
  side: TabList;
}

function keepOnly(list: TabList, kind: PaneTab["kind"]): TabList {
  const tabs = list.tabs.filter((tab) => tab.kind === kind);
  const shown = activeTab(list);
  const first = tabs[0];
  if (shown?.kind === kind) return { tabs, activeKey: list.activeKey };
  return { tabs, activeKey: first ? tabKey(first) : null };
}

export function promoteSide(side: TabList): PromotedPanes {
  return { main: keepOnly(side, "page"), side: keepOnly(side, "file") };
}
