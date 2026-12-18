import { openTab, tabKey, type PaneTab, type TabList } from "./pane-tabs";

export function replaceActive(list: TabList, tab: PaneTab): TabList {
  const key = tabKey(tab);
  const exists = list.tabs.some((item) => tabKey(item) === key);
  const activeIndex = list.tabs.findIndex((item) => tabKey(item) === list.activeKey);
  if (exists || activeIndex === -1) return openTab(list, tab);
  const tabs = list.tabs.map((item, position) => (position === activeIndex ? tab : item));
  return { tabs, activeKey: key };
}

export function moveTab(list: TabList, key: string, toIndex: number): TabList {
  const tab = list.tabs.find((item) => tabKey(item) === key);
  if (!tab) return list;
  const rest = list.tabs.filter((item) => tabKey(item) !== key);
  const tabs = [...rest.slice(0, toIndex), tab, ...rest.slice(toIndex)];
  return { tabs, activeKey: list.activeKey };
}

export function insertTab(list: TabList, tab: PaneTab, index: number): TabList {
  const key = tabKey(tab);
  const rest = list.tabs.filter((item) => tabKey(item) !== key);
  return { tabs: [...rest.slice(0, index), tab, ...rest.slice(index)], activeKey: key };
}

export function dropTab(list: TabList, key: string): TabList {
  const tabs = list.tabs.filter((item) => tabKey(item) !== key);
  return { tabs, activeKey: list.activeKey === key ? null : list.activeKey };
}
