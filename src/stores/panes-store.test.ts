import { beforeEach, describe, expect, test } from "bun:test";
import { tabKey, type PaneTab } from "../features/split-view/model/pane-tabs";
import { usePanesStore } from "./panes-store";

const page = (nodeId: number): PaneTab => ({ kind: "page", nodeId, title: `Page ${nodeId}` });
const file = (attachmentId: string): PaneTab => ({ kind: "file", attachmentId, title: `${attachmentId}.pdf` });
const panes = () => usePanesStore.getState();
const mainKeys = () => panes().mainTabs.tabs.map(tabKey);
const sideKeys = () => panes().tabs.map(tabKey);

beforeEach(() => {
  usePanesStore.setState({ tabs: [], activeKey: null, sideOpen: false, mainTabs: { tabs: [], activeKey: null } });
});

describe("main pane tabs", () => {
  test("picking pages one after another swaps the shown tab instead of piling up", () => {
    panes().showMainPage(page(1));
    panes().showMainPage(page(2));
    expect(mainKeys()).toEqual(["page:2"]);
  });

  test("a dropped page is added next to the shown one", () => {
    panes().showMainPage(page(1));
    panes().addMainTab(page(2));
    expect(mainKeys()).toEqual(["page:1", "page:2"]);
    expect(panes().mainTabs.activeKey).toBe("page:2");
  });

  test("closing the last main tab hands the side pane's pages to the main pane", () => {
    panes().showMainPage(page(1));
    panes().openSide(page(2));
    panes().openSide(file("a"));
    panes().closeMainTab("page:1");
    expect(mainKeys()).toEqual(["page:2"]);
    expect(sideKeys()).toEqual(["file:a"]);
    expect(panes().sideOpen).toBe(true);
  });

  test("when the side pane had only pages the split ends", () => {
    panes().showMainPage(page(1));
    panes().openSide(page(2));
    panes().closeMainTab("page:1");
    expect(panes().sideOpen).toBe(false);
    expect(panes().mainTabs.activeKey).toBe("page:2");
  });

  test("closePage removes a gone page from both panes; closeSidePage only from the side", () => {
    panes().showMainPage(page(1));
    panes().openSide(page(1));
    panes().openSide(page(2));
    panes().closeSidePage(1);
    expect(mainKeys()).toEqual(["page:1"]);
    panes().closePage(1);
    expect(mainKeys()).toEqual([]);
    expect(sideKeys()).toEqual(["page:2"]);
  });
});

describe("moving tabs", () => {
  test("reorders within a pane", () => {
    panes().openSide(page(1));
    panes().openSide(page(2));
    panes().reorderTab("side", "page:2", 0);
    expect(sideKeys()).toEqual(["page:2", "page:1"]);
  });

  test("a page can move from the side pane into the main pane", () => {
    panes().showMainPage(page(1));
    panes().openSide(page(2));
    panes().openSide(page(3));
    panes().moveTabToOtherPane("side", "page:2", 0);
    expect(mainKeys()).toEqual(["page:2", "page:1"]);
    expect(sideKeys()).toEqual(["page:3"]);
  });

  test("files cannot move into the main pane", () => {
    panes().showMainPage(page(1));
    panes().openSide(file("a"));
    panes().moveTabToOtherPane("side", "file:a", 0);
    expect(sideKeys()).toEqual(["file:a"]);
  });

  test("the main pane's only tab cannot be moved away", () => {
    panes().showMainPage(page(1));
    panes().openSide(page(2));
    panes().moveTabToOtherPane("main", "page:1", 0);
    expect(mainKeys()).toEqual(["page:1"]);
  });
});
