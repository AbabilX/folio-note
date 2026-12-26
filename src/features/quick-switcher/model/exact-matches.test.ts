import { describe, expect, test } from "bun:test";
import { rankMatches } from "./rank-matches";
import { node } from "./test-nodes";

const longer = Array.from({ length: 40 }, (_, index) => node(index + 100, null, "page", `Order ${120 + index}`, { updated_at: 1000 + index }));
const first = (titles: string[], query: string) => rankMatches(titles.map((title, index) => node(index + 1, null, "page", title, { updated_at: index })), query)[0].node.title;

describe("exact matches", () => {
  test("the exact number comes first, however many longer ones were edited later", () => {
    const nodes = [node(1, null, "page", "Order 12"), ...longer];
    expect(rankMatches(nodes, "Order 12")[0].node.title).toBe("Order 12");
  });

  test("an exact number later in a title still beats a longer number", () => {
    const nodes = [node(1, null, "page", "Old order 12"), ...longer];
    expect(rankMatches(nodes, "order 12")[0].node.title).toBe("Old order 12");
  });

  test("works for Bangla numbers and words", () => {
    expect(first(["রসিদ ১২", "রসিদ ১২৫"], "রসিদ ১২")).toBe("রসিদ ১২");
    expect(first(["বাজার", "বাজারের হিসাব"], "বাজার")).toBe("বাজার");
  });

  test("a whole word comes before a longer word of the same kind", () => {
    expect(first(["Plan for later", "Planet"], "plan")).toBe("Plan for later");
  });

  test("a word at the start still beats a whole word later on", () => {
    expect(first(["Planet", "Weekly plan"], "plan")).toBe("Planet");
  });
});
