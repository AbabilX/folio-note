import { afterEach, describe, expect, test } from "bun:test";
import { findByType, findElement } from "../../lib/testing/element-tree";
import { installAppWindow, settle } from "../../lib/testing/fake-app-window";
import { runHooks } from "../../lib/testing/hook-runner";
import type { TreeNode } from "../../lib/types";
import { usePanesStore } from "../../stores/panes-store";
import { useTreeStore } from "../../stores/tree-store";
import { useLiveSyncStore } from "../live-sync";
import { SwitcherDialog } from "./switcher-dialog";

const page = (id: number, title: string, spaceId = 1) => ({ id, title, space_id: spaceId, parent_id: null, kind: "page", icon: "", trashed_at: null, updated_at: 0 }) as unknown as TreeNode;

let restore = () => undefined as unknown;
afterEach(() => {
  restore();
  useTreeStore.setState({ spaceId: null, nodes: [], nodesBySpace: {}, selectedId: null });
  usePanesStore.setState({ tabs: [], activeKey: null, sideOpen: false });
});

function openDialog(props: { initialQuery: string; tagSpaceId?: number; besideOnly?: boolean }) {
  const render = runHooks(() => SwitcherDialog({ ...props, onClose: () => undefined }));
  const settled = async () => {
    render();
    await settle();
    render();
    await settle();
    return render();
  };
  return { render, settled };
}

const sectionPages = (tree: unknown) =>
  findElement(tree, (element) => element.props.items !== undefined && element.props.heading !== "In pages")!.props;

describe("SwitcherDialog", () => {
  test("a live-sync tick with nothing new does not scroll the list back", async () => {
    restore = installAppWindow({ search_pages: () => [], list_tags: () => [] });
    useTreeStore.setState({ spaceId: 1, nodes: [page(1, "plan")] });
    const { render, settled } = openDialog({ initialQuery: "p" });
    let scrolls = 0;
    const tree = render();
    const results = findElement(tree, (element) => element.props.className === "cd-results")!;
    (results.props as { ref: { current: unknown } }).ref.current = { querySelector: () => ({ scrollIntoView: () => (scrolls += 1) }) };
    await settled();
    const before = scrolls;
    for (let tick = 1; tick <= 5; tick += 1) {
      useLiveSyncStore.setState({ tick });
      render();
    }
    expect(scrolls).toBe(before);
  });

  test("a title starting with # is still found when no tag matches", async () => {
    restore = installAppWindow({ search_pages: () => [], list_tags: () => [] });
    useTreeStore.setState({ spaceId: 1, nodes: [page(1, "#1 Priorities")] });
    const tree = await openDialog({ initialQuery: "#1" }).settled();
    expect(sectionPages(tree).items.map((item: { node: TreeNode }) => item.node.id)).toEqual([1]);
  });

  test("a tag from another space is searched there and opens beside", async () => {
    const other = page(7, "Plan", 1);
    restore = installAppWindow({
      list_tags: ({ spaceId }) => (spaceId === 1 ? [{ tag: "work", count: 1 }] : []),
      find_pages: ({ spaceId }) => (spaceId === 1 ? [other] : []),
    });
    useTreeStore.setState({ spaceId: 2, nodes: [], nodesBySpace: { 1: [other] } });
    const tree = await openDialog({ initialQuery: "#work", tagSpaceId: 1 }).settled();
    const section = sectionPages(tree);
    expect(section.items.map((item: { node: TreeNode }) => item.node.id)).toEqual([7]);
    section.onChoose(section.items[0]);
    expect(usePanesStore.getState().tabs).toEqual([{ kind: "page", nodeId: 7, title: "Plan" }]);
  });

  test("in a page window a chosen page opens beside", async () => {
    const found = page(3, "Plan");
    restore = installAppWindow({ list_tags: () => [{ tag: "work", count: 1 }], find_pages: () => [found] });
    useTreeStore.setState({ spaceId: 1, nodes: [found] });
    const tree = await openDialog({ initialQuery: "#work", besideOnly: true }).settled();
    const section = sectionPages(tree);
    section.onChoose(section.items[0]);
    expect(usePanesStore.getState().tabs.map((tab) => tab.title)).toEqual(["Plan"]);
    expect(useTreeStore.getState().selectedId).toBeNull();
  });

  test("shows the tag section", async () => {
    restore = installAppWindow({ list_tags: () => [{ tag: "work", count: 1 }] });
    useTreeStore.setState({ spaceId: 1, nodes: [] });
    const tree = await openDialog({ initialQuery: "#wo" }).settled();
    expect(findByType(tree, "TagSection")!.props.tags).toHaveLength(1);
  });
});
