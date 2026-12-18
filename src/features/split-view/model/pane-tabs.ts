export type PaneTab =
  | { kind: "page"; nodeId: number; title: string }
  | { kind: "file"; attachmentId: string; title: string };

export interface TabList {
  tabs: PaneTab[];
  activeKey: string | null;
}

export function tabKey(tab: PaneTab): string {
  return tab.kind === "page" ? `page:${tab.nodeId}` : `file:${tab.attachmentId}`;
}

export function openTab(list: TabList, tab: PaneTab): TabList {
  const key = tabKey(tab);
  const exists = list.tabs.some((item) => tabKey(item) === key);
  const tabs = exists ? list.tabs.map((item) => (tabKey(item) === key ? tab : item)) : [...list.tabs, tab];
  return { tabs, activeKey: key };
}

export function closeTab(list: TabList, key: string): TabList {
  const index = list.tabs.findIndex((item) => tabKey(item) === key);
  if (index === -1) return list;
  const tabs = list.tabs.filter((_, position) => position !== index);
  if (list.activeKey !== key) return { tabs, activeKey: list.activeKey };
  const neighbour = tabs[index] ?? tabs[index - 1] ?? null;
  return { tabs, activeKey: neighbour ? tabKey(neighbour) : null };
}

export function focusTab(list: TabList, key: string): TabList {
  const exists = list.tabs.some((item) => tabKey(item) === key);
  return exists ? { tabs: list.tabs, activeKey: key } : list;
}

export function closePage(list: TabList, nodeId: number): TabList {
  return closeTab(list, `page:${nodeId}`);
}

export function activeTab(list: TabList): PaneTab | null {
  return list.tabs.find((item) => tabKey(item) === list.activeKey) ?? null;
}
