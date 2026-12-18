import { describe, expect, test } from "bun:test";
import type { TextMatch } from "../../../lib/types";
import { bodyItems } from "./body-items";
import { node } from "./test-nodes";

const nodes = [node(1, null, "folder", "Work"), node(2, 1, "page", "Plan"), node(3, null, "page", "Diary")];

function match(node_id: number, snippet = "x"): TextMatch {
  return { node_id, title: "", space_id: 1, snippet, rank: -1 };
}

describe("bodyItems", () => {
  test("keeps order and adds the folder path and snippet", () => {
    const items = bodyItems([match(3, "a"), match(2, "b")], nodes, []);
    expect(items.map((item) => [item.node.id, item.path, item.snippet])).toEqual([
      [3, "", "a"],
      [2, "Work", "b"],
    ]);
  });

  test("skips pages already listed by title and pages not in this tree", () => {
    expect(bodyItems([match(2), match(3), match(99)], nodes, [2]).map((item) => item.node.id)).toEqual([3]);
  });
});
