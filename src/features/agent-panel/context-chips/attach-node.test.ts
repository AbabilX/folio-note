import { beforeEach, describe, expect, test } from "bun:test";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useTreeStore } from "../../../stores/tree-store";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { attachNode } from "./attach-node";

describe("attachNode", () => {
  beforeEach(() => {
    useAgentContextStore.getState().clear();
    useTreeStore.setState({
      nodes: [
        makeNode(1, null, 0, { kind: "folder", title: "Bangla Notes" }),
        makeNode(2, 1, 0, { kind: "page", title: "Chapter 1" }),
        makeNode(3, null, 1, { kind: "folder", title: "Old Folder", trashed_at: 1000 }),
      ],
    });
  });

  test("attaches dragged folders and pages into agent context chips", () => {
    expect(attachNode(1)).toBe(true);
    expect(attachNode(2)).toBe(true);
    expect(useAgentContextStore.getState().pages.map((item) => [item.id, item.kind, item.title])).toEqual([
      [1, "folder", "Bangla Notes"],
      [2, "page", "Chapter 1"],
    ]);
  });

  test("ignores missing or trashed nodes", () => {
    expect(attachNode(3)).toBe(false);
    expect(attachNode(999)).toBe(false);
    expect(useAgentContextStore.getState().pages).toHaveLength(0);
  });
});
