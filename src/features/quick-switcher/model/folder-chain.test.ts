import { describe, expect, test } from "bun:test";
import { folderChain } from "./folder-chain";
import { node } from "./test-nodes";

const nodes = [node(1, null, "folder", "Work"), node(2, 1, "folder", "Plans"), node(3, 2, "page", "Q1")];

describe("folderChain", () => {
  test("lists a folder and everything above it", () => {
    expect(folderChain(nodes, nodes[1])).toEqual([2, 1]);
  });

  test("a top level folder is only itself", () => {
    expect(folderChain(nodes, nodes[0])).toEqual([1]);
  });
});
