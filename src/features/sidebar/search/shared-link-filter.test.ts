import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { findByType, findElement } from "../../../lib/testing/element-tree";
import { installAppWindow, settle } from "../../../lib/testing/fake-app-window";
import { runHooks } from "../../../lib/testing/hook-runner";
import { useTreeStore } from "../../../stores/tree-store";
import { useLockStore } from "../../app-lock/lock-store";
import { useOpenSharedStore } from "../../open-shared/open-shared-store";
import { TreeView } from "../tree/tree-view";
import { SearchBox } from "./search-box";
import { useSearchStore } from "./search-store";

const LINK = "folionote://share/abcdefghjk";
const ADDRESS = "https://docs.ababilx.com/abcdefghjk";
const realLook = useOpenSharedStore.getState().look;

let restore = () => undefined as unknown;
let searched = 0;
let looked: string[] = [];

beforeEach(() => {
  searched = 0;
  looked = [];
  restore = installAppWindow({ share_ready: () => ({ share: true, open: true }), search_pages: (args) => (String(args.query).includes("abcdefghjk") && (searched += 1), []) });
  useLockStore.setState({ gate: "open" });
  useOpenSharedStore.setState({ step: "closed", look: async (link) => void looked.push(link) });
  useTreeStore.setState({ spaceId: 1, nodes: [] });
  useSearchStore.setState({ query: LINK, open: true });
});
afterEach(() => {
  restore();
  useOpenSharedStore.setState({ look: realLook });
  useLockStore.setState({ gate: "checking" });
  useTreeStore.setState({ spaceId: null, nodes: [] });
  useSearchStore.getState().clear();
});

async function rendered<T>(component: () => T) {
  const render = runHooks(component);
  render();
  await settle();
  return render();
}

describe("a shared link in the sidebar filter", () => {
  test("Enter opens it and clears the filter", async () => {
    const tree = await rendered(SearchBox);
    expect(findByType(tree, "SharedLinkOffer")!.props.address).toBe(ADDRESS);
    findElement(tree, (element) => element.type === "input")!.props.onKeyDown({ key: "Enter", nativeEvent: {}, preventDefault: () => undefined });
    expect(looked).toEqual([ADDRESS]);
    expect(useSearchStore.getState()).toMatchObject({ query: "", open: false });
  });

  test("the tree is not filtered and says nothing about matches", async () => {
    const tree = await rendered(() => TreeView({ space: null }));
    expect(findByType(tree, "TreeBranch")!.props.visible).toBeNull();
    expect(findElement(tree, (element) => element.props.className === "sb-note")).toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(searched).toBe(0);
  });
});
