import { describe, expect, test } from "bun:test";
import { planDrop, zoneFromPointer } from "./drop-plan";
import { openTab, type PaneTab, type TabList } from "./pane-tabs";

const page = (nodeId: number): PaneTab => ({ kind: "page", nodeId, title: "Page" });
const file = (attachmentId: string): PaneTab => ({ kind: "file", attachmentId, title: "a.pdf" });
const empty: TabList = { tabs: [], activeKey: null };

describe("zoneFromPointer", () => {
  test("left half is the main pane, right half the side pane", () => {
    expect(zoneFromPointer(100, 800, "page")).toBe("main");
    expect(zoneFromPointer(399, 800, "page")).toBe("main");
    expect(zoneFromPointer(400, 800, "page")).toBe("side");
    expect(zoneFromPointer(790, 800, "page")).toBe("side");
  });

  test("files always go to the side pane", () => {
    expect(zoneFromPointer(10, 800, "file")).toBe("side");
  });
});

describe("planDrop", () => {
  test("a page dropped on the left opens in the main pane", () => {
    expect(planDrop("main", page(5), 1, empty)).toEqual({ type: "open-main", nodeId: 5 });
  });

  test("a page dropped on the right opens as a side tab", () => {
    expect(planDrop("side", page(5), 1, empty)).toEqual({ type: "open-side", tab: page(5) });
  });

  test("the page already in the main pane is only focused, never opened twice", () => {
    expect(planDrop("side", page(1), 1, empty)).toEqual({ type: "focus-main" });
    expect(planDrop("main", page(1), 1, empty)).toEqual({ type: "focus-main" });
  });

  test("a page already in the side pane is only focused there", () => {
    const list = openTab(empty, page(5));
    expect(planDrop("main", page(5), 1, list)).toEqual({ type: "focus-side", key: "page:5" });
  });

  test("a file opens as a side tab, or focuses its tab", () => {
    expect(planDrop("side", file("a"), 1, empty)).toEqual({ type: "open-side", tab: file("a") });
    expect(planDrop("side", file("a"), 1, openTab(empty, file("a")))).toEqual({ type: "focus-side", key: "file:a" });
  });

  test("there are never more than two panes, with no page open in main", () => {
    expect(planDrop("side", page(5), null, empty)).toEqual({ type: "open-side", tab: page(5) });
    expect(planDrop("main", page(5), null, empty)).toEqual({ type: "open-main", nodeId: 5 });
  });
});
