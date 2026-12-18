import { describe, expect, test } from "bun:test";
import { aiText } from "./copy-actions";

describe("aiText", () => {
  test("adds the page id and the MCP hint", () => {
    expect(aiText("# Plan\n\nBuy milk\n\n", 7)).toBe(
      "# Plan\n\nBuy milk\n\n---\nFolio Note page id: 7. An MCP agent can read it with read_page 7.\n",
    );
  });
});
