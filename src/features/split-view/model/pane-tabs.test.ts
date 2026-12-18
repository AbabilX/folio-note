import { describe, expect, test } from "bun:test";
import { activeTab, closePage, closeTab, focusTab, openTab, tabKey, type PaneTab, type TabList } from "./pane-tabs";

const page = (nodeId: number): PaneTab => ({ kind: "page", nodeId, title: `Page ${nodeId}` });
const file = (attachmentId: string): PaneTab => ({ kind: "file", attachmentId, title: `${attachmentId}.pdf` });
const empty: TabList = { tabs: [], activeKey: null };

describe("tabKey", () => {
  test("pages and files never share a key", () => {
    expect(tabKey(page(1))).toBe("page:1");
    expect(tabKey(file("1"))).toBe("file:1");
  });
});

describe("openTab", () => {
  test("adds a tab at the end and focuses it", () => {
    const list = openTab(openTab(empty, file("a")), file("b"));
    expect(list.tabs.map(tabKey)).toEqual(["file:a", "file:b"]);
    expect(list.activeKey).toBe("file:b");
  });

  test("opening a tab that is already there only focuses it", () => {
    const list = openTab(openTab(openTab(empty, file("a")), file("b")), file("a"));
    expect(list.tabs).toHaveLength(2);
    expect(list.activeKey).toBe("file:a");
  });

  test("reopening keeps the newest title", () => {
    const list = openTab(openTab(empty, page(3)), { kind: "page", nodeId: 3, title: "Renamed" });
    expect(list.tabs[0].title).toBe("Renamed");
  });
});

describe("closeTab", () => {
  const three = openTab(openTab(openTab(empty, file("a")), file("b")), file("c"));

  test("closing the active tab focuses the one on its right", () => {
    const list = closeTab(focusTab(three, "file:b"), "file:b");
    expect(list.activeKey).toBe("file:c");
  });

  test("closing the last active tab focuses the one on its left", () => {
    expect(closeTab(three, "file:c").activeKey).toBe("file:b");
  });

  test("closing another tab keeps the focus", () => {
    expect(closeTab(three, "file:a").activeKey).toBe("file:c");
  });

  test("closing the only tab leaves nothing active", () => {
    expect(closeTab(openTab(empty, file("a")), "file:a")).toEqual(empty);
  });

  test("closing an unknown key changes nothing", () => {
    expect(closeTab(three, "file:z")).toEqual(three);
  });
});

describe("focusTab", () => {
  test("ignores keys that are not open", () => {
    const list = openTab(empty, file("a"));
    expect(focusTab(list, "file:z")).toEqual(list);
  });
});

describe("closePage", () => {
  test("removes the tab of that page only", () => {
    const list = closePage(openTab(openTab(empty, page(1)), file("a")), 1);
    expect(list.tabs.map(tabKey)).toEqual(["file:a"]);
  });
});

describe("activeTab", () => {
  test("returns the focused tab or null", () => {
    expect(activeTab(empty)).toBeNull();
    expect(activeTab(openTab(empty, page(2)))).toEqual(page(2));
  });
});
