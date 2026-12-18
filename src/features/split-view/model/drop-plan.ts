import type { DropZone } from "./drop-zone";
import { tabKey, type PaneTab, type TabList } from "./pane-tabs";

export type PaneName = "main" | "side";
export type SidePlace = "left" | "right" | "keep";

export type DropAction =
  | { type: "none" }
  | { type: "add-main"; tab: PaneTab }
  | { type: "replace-main"; tab: PaneTab }
  | { type: "open-side"; tab: PaneTab; place: SidePlace };

export interface Highlight {
  pane: PaneName;
  part: DropZone;
}

export interface DropPlan {
  action: DropAction;
  highlight: Highlight | null;
}

export interface DropInput {
  zone: DropZone;
  pane: PaneName;
  tab: PaneTab;
  mainPageId: number | null;
  list: TabList;
  sideOpen: boolean;
}

const NOTHING: DropPlan = { action: { type: "none" }, highlight: null };

function addMain(tab: PaneTab): DropPlan {
  return { action: { type: "add-main", tab }, highlight: { pane: "main", part: "center" } };
}

function openSide(tab: PaneTab, place: SidePlace, highlight: Highlight): DropPlan {
  return { action: { type: "open-side", tab, place }, highlight };
}

function planSplit({ zone, tab }: DropInput): DropPlan {
  if (zone === "center" && tab.kind === "page") {
    return { action: { type: "replace-main", tab }, highlight: { pane: "main", part: "center" } };
  }
  const side = zone === "left" ? "left" : "right";
  return openSide(tab, side, { pane: "main", part: side });
}

function planReplace({ pane, tab, list }: DropInput): DropPlan {
  if (pane === "main" && tab.kind === "page") return addMain(tab);
  if (pane === "side" && list.activeKey === tabKey(tab)) return NOTHING;
  return openSide(tab, "keep", { pane: "side", part: "center" });
}

export function planDrop(input: DropInput): DropPlan {
  const { tab, mainPageId, sideOpen } = input;
  if (tab.kind === "page" && tab.nodeId === mainPageId) return NOTHING;
  return sideOpen ? planReplace(input) : planSplit(input);
}
