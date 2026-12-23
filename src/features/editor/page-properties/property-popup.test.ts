import { afterEach, describe, expect, test } from "bun:test";
import { findByType, findElement } from "../../../lib/testing/element-tree";
import { installAppWindow, settle } from "../../../lib/testing/fake-app-window";
import { runHooks } from "../../../lib/testing/hook-runner";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { PagePropertiesRow } from ".";
import { PropertyPopup } from "./property-popup";

let restore = () => undefined as unknown;
afterEach(() => {
  restore();
  useTreeStore.setState({ spaceId: null, nodes: [], nodesBySpace: {} });
});

const stored = { tags: ["work"], status: "", date: null, url: null };

async function openRow(props: { pageId: number; locked: boolean }) {
  const render = runHooks(() => PagePropertiesRow(props));
  render();
  await settle();
  return render;
}

describe("PagePropertiesRow", () => {
  test("a popup does not come back after lock and unlock", async () => {
    restore = installAppWindow({ get_page_properties: () => stored });
    const props = { pageId: 1, locked: false };
    const render = await openRow(props);
    const trigger = { getBoundingClientRect: () => ({ left: 0, top: 0, height: 0 }), isConnected: false };
    findElement(render(), (element) => element.props.className === "prop-add")!.props.onClick({ currentTarget: trigger });
    expect(findByType(render(), "PropertyPopup")).not.toBeNull();
    props.locked = true;
    render();
    render();
    props.locked = false;
    render();
    expect(findByType(render(), "PropertyPopup")).toBeNull();
  });

  test("a page from another space uses its own space for tags", async () => {
    restore = installAppWindow({ get_page_properties: () => stored });
    const node = { id: 9, space_id: 1 } as TreeNode;
    useTreeStore.setState({ spaceId: 2, nodes: [], nodesBySpace: { 1: [node] } });
    const render = await openRow({ pageId: 9, locked: false });
    expect(findByType(render(), "PropertyChips")!.props.spaceId).toBe(1);
  });
});

describe("PropertyPopup", () => {
  test("its content is the part of the menu that scrolls", () => {
    const render = runHooks(() => PropertyPopup({ anchor: { x: 0, y: 0, height: 0 }, label: "Tags", onClose: () => undefined, children: null }));
    const content = findElement(render(), (element) => element.props["aria-label"] === "Tags")!;
    expect(content.props.className.split(" ")).toContain("pm-list");
  });

  async function pressTab(type: string, focusLeaves = false) {
    const render = runHooks(() => PropertyPopup({ anchor: { x: 0, y: 0, height: 0 }, label: "Date", onClose: () => undefined, children: null }));
    const content = findElement(render(), (element) => element.props["aria-label"] === "Date")!;
    let focusCalls = 0;
    let stopped = false;
    const field = { tagName: "INPUT", type, focus: () => (focusCalls += 1) };
    const page = { activeElement: field as unknown };
    const previous = globalThis.document;
    globalThis.document = page as unknown as Document;
    content.props.onKeyDown({
      key: "Tab",
      shiftKey: false,
      target: field,
      nativeEvent: { isComposing: false },
      currentTarget: { querySelectorAll: () => [field] },
      preventDefault: () => (stopped = true),
    });
    if (focusLeaves) page.activeElement = null;
    await settle();
    globalThis.document = previous;
    return { stopped, focusCalls };
  }

  test("Tab moves between day, month and year inside the date field", async () => {
    expect(await pressTab("date")).toEqual({ stopped: false, focusCalls: 0 });
  });

  test("focus comes back when Tab leaves the date field", async () => {
    expect(await pressTab("date", true)).toEqual({ stopped: false, focusCalls: 1 });
  });

  test("Tab stays inside the popup from any other field", async () => {
    expect(await pressTab("text")).toEqual({ stopped: true, focusCalls: 1 });
  });
});
