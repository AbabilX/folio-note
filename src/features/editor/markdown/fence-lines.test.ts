import { describe, expect, test } from "bun:test";
import { linesOutsideFences, nextFenceState } from "./fence-lines";

describe("fence lines", () => {
  test("a fence opens and closes with the same marker", () => {
    expect(nextFenceState("```js", null)).toBe("```");
    expect(nextFenceState("~~~", "```")).toBe("```");
    expect(nextFenceState("````", "```")).toBeNull();
  });

  test("lines inside a code fence are skipped", () => {
    const lines = ["a", "```", "</details>", "```", "b"];
    expect(linesOutsideFences(lines, 0)).toEqual([0, 4]);
  });
});
