import { describe, expect, test } from "bun:test";
import type { TreeNode } from "../../../lib/types";
import { findPageNode, pageLocation } from "./page-location";

const node = (id: number, parent_id: number | null, title: string, space_id = 1) => ({ id, parent_id, title, space_id }) as TreeNode;
const nodes = [node(1, null, "Work"), node(2, 1, "Plan")];
const spaces = [{ id: 1, name: "Home", icon: "", position: 0, theme: "" }];

describe("page location", () => {
  test("names the space and the folders", () => {
    expect(pageLocation(nodes, spaces, nodes[1])).toBe("Home / Work");
    expect(pageLocation(nodes, spaces, nodes[0])).toBe("Home");
  });

  test("finds a page of another space in the cache", () => {
    const other = node(9, null, "Far", 2);
    expect(findPageNode(nodes, { 2: [other] }, 9)).toEqual({ node: other, siblings: [other] });
    expect(findPageNode(nodes, {}, 2)!.node.title).toBe("Plan");
    expect(findPageNode(nodes, {}, 9)).toBeNull();
  });
});
