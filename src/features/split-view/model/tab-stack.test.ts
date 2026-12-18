import { describe, expect, test } from "bun:test";
import { openTab, tabKey, type PaneTab, type TabList } from "./pane-tabs";
import { dropTab, insertTab, moveTab, replaceActive } from "./tab-stack";

const page = (nodeId: number): PaneTab => ({ kind: "page", nodeId, title: `Page ${nodeId}` });
const empty: TabList = { tabs: [], activeKey: null };
const three = openTab(openTab(openTab(empty, page(1)), page(2)), page(3));
const keys = (list: TabList) => list.tabs.map(tabKey);

describe("replaceActive", () => {
  test("swaps the shown tab for the new page in the same spot", () => {
    const list = replaceActive({ ...three, activeKey: "page:2" }, page(9));
    expect(keys(list)).toEqual(["page:1", "page:9", "page:3"]);
    expect(list.activeKey).toBe("page:9");
  });

  test("a page that is already a tab is only brought to the front", () => {
    const list = replaceActive(three, page(1));
    expect(keys(list)).toEqual(["page:1", "page:2", "page:3"]);
    expect(list.activeKey).toBe("page:1");
  });

  test("with nothing shown the page is added at the end", () => {
    const list = replaceActive({ ...three, activeKey: null }, page(9));
    expect(keys(list)).toEqual(["page:1", "page:2", "page:3", "page:9"]);
  });

  test("the first page makes the first tab", () => {
    expect(replaceActive(empty, page(4))).toEqual({ tabs: [page(4)], activeKey: "page:4" });
  });
});

describe("moveTab", () => {
  test("dragging a tab right puts it in the target's spot", () => {
    expect(keys(moveTab(three, "page:1", 2))).toEqual(["page:2", "page:3", "page:1"]);
  });

  test("dragging a tab left puts it in the target's spot", () => {
    expect(keys(moveTab(three, "page:3", 0))).toEqual(["page:3", "page:1", "page:2"]);
  });

  test("an index past the end moves the tab to the end", () => {
    expect(keys(moveTab(three, "page:1", 99))).toEqual(["page:2", "page:3", "page:1"]);
  });

  test("the shown tab stays shown and unknown keys change nothing", () => {
    expect(moveTab(three, "page:1", 2).activeKey).toBe("page:3");
    expect(moveTab(three, "page:7", 0)).toEqual(three);
  });
});

describe("insertTab", () => {
  test("puts a new tab at the index and shows it", () => {
    const list = insertTab(three, page(9), 1);
    expect(keys(list)).toEqual(["page:1", "page:9", "page:2", "page:3"]);
    expect(list.activeKey).toBe("page:9");
  });

  test("a tab that is already there is moved, not doubled", () => {
    expect(keys(insertTab(three, page(3), 0))).toEqual(["page:3", "page:1", "page:2"]);
  });
});

describe("dropTab", () => {
  test("removing the shown tab leaves nothing shown", () => {
    expect(dropTab(three, "page:3")).toEqual({ tabs: [page(1), page(2)], activeKey: null });
  });

  test("removing another tab keeps the shown one", () => {
    expect(dropTab(three, "page:1").activeKey).toBe("page:3");
  });
});
