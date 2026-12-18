import { describe, expect, test } from "bun:test";
import { openTab, type PaneTab, type TabList } from "./pane-tabs";
import { promoteSide } from "./promote-side";

const page = (nodeId: number): PaneTab => ({ kind: "page", nodeId, title: `Page ${nodeId}` });
const file = (attachmentId: string): PaneTab => ({ kind: "file", attachmentId, title: `${attachmentId}.pdf` });
const empty: TabList = { tabs: [], activeKey: null };

describe("promoteSide", () => {
  test("the side pane's pages become the main pane's tabs and its shown page stays shown", () => {
    const side = openTab(openTab(openTab(empty, page(4)), page(5)), page(6));
    const result = promoteSide({ ...side, activeKey: "page:5" });
    expect(result.main).toEqual({ tabs: [page(4), page(5), page(6)], activeKey: "page:5" });
    expect(result.side).toEqual(empty);
  });

  test("files stay beside because the main pane only shows pages", () => {
    const side = openTab(openTab(empty, page(4)), file("a"));
    const result = promoteSide(side);
    expect(result.main).toEqual({ tabs: [page(4)], activeKey: "page:4" });
    expect(result.side).toEqual({ tabs: [file("a")], activeKey: "file:a" });
  });

  test("with only files beside the main pane stays empty", () => {
    const side = openTab(empty, file("a"));
    expect(promoteSide(side)).toEqual({ main: empty, side });
  });
});
