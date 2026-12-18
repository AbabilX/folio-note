import { tabKey, type PaneTab, type TabList } from "./pane-tabs";

export type PaneName = "main" | "side";

export type DropPlan =
  | { type: "focus-main" }
  | { type: "focus-side"; key: string }
  | { type: "open-main"; nodeId: number }
  | { type: "open-side"; tab: PaneTab };

export function zoneFromPointer(offsetX: number, width: number, kind: PaneTab["kind"]): PaneName {
  if (kind === "file") return "side";
  return offsetX < width / 2 ? "main" : "side";
}

export function planDrop(zone: PaneName, tab: PaneTab, mainPageId: number | null, list: TabList): DropPlan {
  if (tab.kind === "page" && tab.nodeId === mainPageId) return { type: "focus-main" };
  const key = tabKey(tab);
  if (list.tabs.some((item) => tabKey(item) === key)) return { type: "focus-side", key };
  if (zone === "main" && tab.kind === "page") return { type: "open-main", nodeId: tab.nodeId };
  return { type: "open-side", tab };
}
