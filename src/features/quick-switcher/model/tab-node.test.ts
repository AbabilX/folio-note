import { describe, expect, test } from "bun:test";
import { nodeIdForTabKey } from "./tab-node";
import { node } from "./test-nodes";

const nodes = [node(4, null, "page", "Diary"), node(7, null, "file", "a.png", { attachment_id: "abc" })];

describe("nodeIdForTabKey", () => {
  test("reads the id of a page tab", () => {
    expect(nodeIdForTabKey(nodes, "page:4")).toBe(4);
  });

  test("finds the node that owns a file tab", () => {
    expect(nodeIdForTabKey(nodes, "file:abc")).toBe(7);
  });

  test("is null for an unknown tab", () => {
    expect(nodeIdForTabKey(nodes, "file:zzz")).toBe(null);
  });
});
