import { afterEach, beforeEach, describe, expect, spyOn, test } from "bun:test";
import { notes } from "../lib/api-notes";
import type { TreeNode } from "../lib/types";
import { useTreeStore } from "./tree-store";

function node(id: number, spaceId: number, title: string): TreeNode {
  return {
    id,
    space_id: spaceId,
    parent_id: null,
    kind: "page",
    title,
    icon: "",
    position: id,
    favorite: false,
    pinned_position: null,
    locked: false,
    layout: "normal",
    attachment_id: null,
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

let listNodesSpy: ReturnType<typeof spyOn> | null = null;

beforeEach(() => {
  useTreeStore.setState({
    spaceId: null,
    nodes: [],
    nodesBySpace: {},
    selectedId: null,
    targetId: null,
    openFolders: [],
    renamingId: null,
  });
});

afterEach(() => {
  listNodesSpy?.mockRestore();
  listNodesSpy = null;
});

describe("tree-store caching and races", () => {
  test("applyCached switches space and nodes synchronously when cached", () => {
    const space1Nodes = [node(1, 1, "Alpha")];
    const space2Nodes = [node(2, 2, "Beta")];
    useTreeStore.setState({
      spaceId: 1,
      nodes: space1Nodes,
      selectedId: 1,
      targetId: 1,
      nodesBySpace: { 1: space1Nodes, 2: space2Nodes },
    });

    const hit = useTreeStore.getState().applyCached(2);

    expect(hit).toBe(true);
    expect(useTreeStore.getState().spaceId).toBe(2);
    expect(useTreeStore.getState().nodes).toEqual(space2Nodes);
    expect(useTreeStore.getState().selectedId).toBeNull();
    expect(useTreeStore.getState().targetId).toBeNull();
  });

  test("applyCached does not mutate spaceId on cache miss", () => {
    const space1Nodes = [node(1, 1, "Alpha")];
    useTreeStore.setState({ spaceId: 1, nodes: space1Nodes, nodesBySpace: { 1: space1Nodes } });

    const hit = useTreeStore.getState().applyCached(99);

    expect(hit).toBe(false);
    expect(useTreeStore.getState().spaceId).toBe(1);
    expect(useTreeStore.getState().nodes).toEqual(space1Nodes);
  });

  test("prefetch warms cache without changing the active space", async () => {
    const space1Nodes = [node(1, 1, "Alpha")];
    const space2Nodes = [node(2, 2, "Beta")];
    useTreeStore.setState({ spaceId: 1, nodes: space1Nodes, nodesBySpace: { 1: space1Nodes } });
    listNodesSpy = spyOn(notes, "listNodes").mockResolvedValue(space2Nodes);

    await useTreeStore.getState().prefetch(2);

    expect(useTreeStore.getState().spaceId).toBe(1);
    expect(useTreeStore.getState().nodes).toEqual(space1Nodes);
    expect(useTreeStore.getState().nodesBySpace[2]).toEqual(space2Nodes);
  });

  test("load shows cached nodes immediately and refreshes from SQLite", async () => {
    const cached = [node(2, 2, "Old title")];
    const fresh = [node(2, 2, "Fresh title")];
    const pending = deferred<TreeNode[]>();
    useTreeStore.setState({
      spaceId: 1,
      nodes: [node(1, 1, "Space 1")],
      nodesBySpace: { 2: cached },
    });
    listNodesSpy = spyOn(notes, "listNodes").mockReturnValue(pending.promise);

    const loading = useTreeStore.getState().load(2);
    expect(useTreeStore.getState().spaceId).toBe(2);
    expect(useTreeStore.getState().nodes).toEqual(cached);

    pending.resolve(fresh);
    await loading;
    expect(useTreeStore.getState().nodes).toEqual(fresh);
    expect(useTreeStore.getState().nodesBySpace[2]).toEqual(fresh);
  });

  test("stale load response from an earlier space cannot overwrite a newer switch", async () => {
    const reqB = deferred<TreeNode[]>();
    const reqC = deferred<TreeNode[]>();
    const nodesB = [node(2, 2, "Space B")];
    const nodesC = [node(3, 3, "Space C")];
    listNodesSpy = spyOn(notes, "listNodes").mockImplementation((spaceId: number) =>
      spaceId === 2 ? reqB.promise : reqC.promise,
    );

    const loadB = useTreeStore.getState().load(2);
    const loadC = useTreeStore.getState().load(3);

    reqC.resolve(nodesC);
    await loadC;
    expect(useTreeStore.getState().spaceId).toBe(3);
    expect(useTreeStore.getState().nodes).toEqual(nodesC);

    reqB.resolve(nodesB);
    await loadB;
    expect(useTreeStore.getState().spaceId).toBe(3);
    expect(useTreeStore.getState().nodes).toEqual(nodesC);
    expect(useTreeStore.getState().nodesBySpace[2]).toEqual(nodesB);
  });

  test("syncLive updates both active nodes and cache", () => {
    const updated = [node(1, 1, "Live updated")];
    useTreeStore.setState({ spaceId: 1, nodes: [node(1, 1, "Before")], nodesBySpace: {} });

    useTreeStore.getState().syncLive(1, updated, 1, []);

    expect(useTreeStore.getState().nodes).toEqual(updated);
    expect(useTreeStore.getState().nodesBySpace[1]).toEqual(updated);
  });

  test("load keeps active nodes reference stable when SQLite matches cache", async () => {
    const cached = [node(2, 2, "Same")];
    useTreeStore.setState({ spaceId: 2, nodes: cached, nodesBySpace: { 2: cached } });
    listNodesSpy = spyOn(notes, "listNodes").mockResolvedValue([node(2, 2, "Same")]);

    await useTreeStore.getState().load(2);

    expect(useTreeStore.getState().nodes).toBe(cached);
  });
});
