import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { findByType, findElement } from "../../lib/testing/element-tree";
import { installAppWindow, settle } from "../../lib/testing/fake-app-window";
import { runHooks } from "../../lib/testing/hook-runner";
import { useTreeStore } from "../../stores/tree-store";
import { useLockStore } from "../app-lock/lock-store";
import { useOpenSharedStore } from "../open-shared/open-shared-store";
import { SwitcherDialog } from "./switcher-dialog";

const LINK = "docs.ababilx.com/abcdefghjk";
const ADDRESS = "https://docs.ababilx.com/abcdefghjk";
const realLook = useOpenSharedStore.getState().look;

let restore = () => undefined as unknown;
let calls: string[] = [];
let looked: string[] = [];

function install(canOpen: boolean) {
  const record = (name: string, answer: unknown) => () => (calls.push(name), answer);
  restore = installAppWindow({
    share_ready: record("share_ready", { share: canOpen, open: canOpen }),
    // Only searches for the link count: a late timer of another test file may search too.
    search_pages: (args) => (String(args.query).includes("ababilx") && calls.push("search_pages"), []),
    list_tags: record("list_tags", []),
  });
}

beforeEach(() => {
  calls = [];
  looked = [];
  useLockStore.setState({ gate: "open" });
  useOpenSharedStore.setState({ step: "closed", look: async (link) => void looked.push(link) });
  useTreeStore.setState({ spaceId: 1, nodes: [] });
});
afterEach(async () => {
  await new Promise((resolve) => setTimeout(resolve, 200));
  restore();
  useOpenSharedStore.setState({ step: "closed", look: realLook });
  useLockStore.setState({ gate: "checking" });
  useTreeStore.setState({ spaceId: null, nodes: [] });
});

async function openDialog(initialQuery: string, besideOnly = false) {
  const order: string[] = [];
  const render = runHooks(() => SwitcherDialog({ initialQuery, besideOnly, onClose: () => order.push("closed") }));
  render();
  await settle();
  render();
  await settle();
  return { render, order, tree: render() };
}

const offer = (tree: unknown) => findByType(tree, "SharedLinkOffer");
const hasEmptyText = (tree: unknown) => findElement(tree, (element) => element.props.className === "cd-results")!.props.children[0] !== false;
const searchBox = (tree: unknown) => findElement(tree, (element) => element.props.onSearch !== undefined)!.props;
const enter = { key: "Enter", nativeEvent: {}, preventDefault: () => undefined };

describe("a shared link in the switcher", () => {
  test("is offered alone, selected, with nothing else searched", async () => {
    install(true);
    const { tree } = await openDialog(` ${LINK} `);
    expect(offer(tree)!.props).toMatchObject({ address: ADDRESS, selected: true });
    expect(hasEmptyText(tree)).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(calls).toEqual(["share_ready"]);
  });

  test("Enter closes the switcher and then looks at the link", async () => {
    install(true);
    const { tree, order } = await openDialog(LINK);
    searchBox(tree).onSearchKeyDown(enter);
    expect(order).toEqual(["closed"]);
    await settle();
    expect(looked).toEqual([ADDRESS]);
  });

  test("typing after pasting goes back to the normal search", async () => {
    install(true);
    const { tree, render } = await openDialog(LINK);
    searchBox(tree).onSearch(`${LINK} plan`);
    expect(offer(render())).toBeNull();
    expect(hasEmptyText(render())).toBe(true);
  });

  test("is not offered by a build without addresses", async () => {
    install(false);
    const { tree } = await openDialog(LINK);
    expect(offer(tree)).toBeNull();
    expect(hasEmptyText(tree)).toBe(true);
  });

  test("is not offered while the app is locked, and a late lock stops it", async () => {
    install(true);
    const { tree, render } = await openDialog(LINK);
    useLockStore.setState({ gate: "locked" });
    offer(tree)!.props.onOpen();
    await settle();
    expect(looked).toEqual([]);
    expect(offer(render())).toBeNull();
  });

  test("is not offered while a shared note is already open or being saved", async () => {
    install(true);
    for (const step of ["looking", "asking", "saving"] as const) {
      useOpenSharedStore.setState({ step });
      expect(offer((await openDialog(LINK)).tree)).toBeNull();
    }
  });

  test("is not offered in a page window, which has no shared note dialog", async () => {
    install(true);
    expect(offer((await openDialog(LINK, true)).tree)).toBeNull();
  });
});
