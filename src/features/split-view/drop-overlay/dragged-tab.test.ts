import { describe, expect, test } from "bun:test";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { tabForNode } from "./dragged-tab";

describe("tabForNode", () => {
  test("a page becomes a page tab", () => {
    expect(tabForNode(makeNode(4, null, 0, { title: "Plan" }))).toEqual({ kind: "page", nodeId: 4, title: "Plan" });
  });

  test("a file becomes a file tab", () => {
    const node = makeNode(5, null, 0, { kind: "file", title: "a.pdf", attachment_id: "abc" });
    expect(tabForNode(node)).toEqual({ kind: "file", attachmentId: "abc", title: "a.pdf" });
  });

  test("folders, broken files and missing nodes cannot open in a pane", () => {
    expect(tabForNode(makeNode(1, null, 0, { kind: "folder" }))).toBeNull();
    expect(tabForNode(makeNode(2, null, 0, { kind: "file", attachment_id: null }))).toBeNull();
    expect(tabForNode(undefined)).toBeNull();
  });
});
