import { closeTab, tabKey, type TabList } from "./pane-tabs";
import type { PaneName } from "./drop-plan";
import { insertTab } from "./tab-stack";

export interface BothPanes {
  main: TabList;
  side: TabList;
}

export function moveAcross(panes: BothPanes, from: PaneName, key: string, index: number): BothPanes | null {
  const source = panes[from];
  const tab = source.tabs.find((item) => tabKey(item) === key);
  if (!tab) return null;
  if (from === "side" && tab.kind !== "page") return null;
  if (from === "main" && source.tabs.length <= 1) return null;
  const target = from === "main" ? panes.side : panes.main;
  const moved = { left: closeTab(source, key), right: insertTab(target, tab, index) };
  return from === "main" ? { main: moved.left, side: moved.right } : { main: moved.right, side: moved.left };
}
