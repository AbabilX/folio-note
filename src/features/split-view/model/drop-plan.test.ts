import { describe, expect, test } from "bun:test";
import { planDrop, type DropInput } from "./drop-plan";
import { openTab, type PaneTab, type TabList } from "./pane-tabs";

const page = (nodeId: number): PaneTab => ({ kind: "page", nodeId, title: "Page" });
const file = (attachmentId: string): PaneTab => ({ kind: "file", attachmentId, title: "a.pdf" });
const empty: TabList = { tabs: [], activeKey: null };
const single = { mainPageId: 1, list: empty, sideOpen: false };

function input(overrides: Partial<DropInput>): DropInput {
  return { zone: "center", pane: "main", tab: page(5), ...single, ...overrides };
}

describe("planDrop with one pane", () => {
  test("left edge opens the item as a new left pane", () => {
    expect(planDrop(input({ zone: "left" }))).toEqual({
      action: { type: "open-side", tab: page(5), place: "left" },
      highlight: { pane: "main", part: "left" },
    });
  });

  test("right edge opens the item as a new right pane", () => {
    expect(planDrop(input({ zone: "right", tab: file("a") }))).toEqual({
      action: { type: "open-side", tab: file("a"), place: "right" },
      highlight: { pane: "main", part: "right" },
    });
  });

  test("the middle replaces the page, so no hidden tabs pile up", () => {
    expect(planDrop(input({}))).toEqual({
      action: { type: "replace-main", tab: page(5) },
      highlight: { pane: "main", part: "center" },
    });
  });

  test("a file dropped in the middle cannot replace the editor, so it splits right", () => {
    expect(planDrop(input({ tab: file("a") }))).toEqual({
      action: { type: "open-side", tab: file("a"), place: "right" },
      highlight: { pane: "main", part: "right" },
    });
  });

  test("the page already shown does nothing, wherever it lands", () => {
    for (const zone of ["left", "center", "right"] as const) {
      expect(planDrop(input({ zone, tab: page(1) }))).toEqual({ action: { type: "none" }, highlight: null });
    }
  });

  test("with no page open, the middle opens the page there", () => {
    expect(planDrop(input({ mainPageId: null })).action).toEqual({ type: "replace-main", tab: page(5) });
  });
});

describe("planDrop with two panes", () => {
  const two = { list: openTab(empty, page(7)), sideOpen: true };

  test("a page dropped on the main pane is added there as a new tab", () => {
    expect(planDrop(input({ ...two }))).toEqual({
      action: { type: "add-main", tab: page(5) },
      highlight: { pane: "main", part: "center" },
    });
  });

  test("anything dropped on the side pane is added there as the shown tab", () => {
    expect(planDrop(input({ ...two, pane: "side", tab: file("a") }))).toEqual({
      action: { type: "open-side", tab: file("a"), place: "keep" },
      highlight: { pane: "side", part: "center" },
    });
  });

  test("a file dropped on the main pane goes to the side pane", () => {
    expect(planDrop(input({ ...two, tab: file("a") }))).toEqual({
      action: { type: "open-side", tab: file("a"), place: "keep" },
      highlight: { pane: "side", part: "center" },
    });
  });

  test("the tab already shown in the side pane does nothing there", () => {
    expect(planDrop(input({ ...two, pane: "side", tab: page(7) }))).toEqual({ action: { type: "none" }, highlight: null });
  });

  test("a hidden side tab is brought to the front instead of opened twice", () => {
    const list = openTab(openTab(empty, page(8)), page(7));
    expect(planDrop(input({ ...two, list, pane: "side", tab: page(8) })).action).toEqual({ type: "open-side", tab: page(8), place: "keep" });
  });

  test("the main page dropped on the side pane does nothing", () => {
    expect(planDrop(input({ ...two, pane: "side", tab: page(1) }))).toEqual({ action: { type: "none" }, highlight: null });
  });
});
