import { describe, expect, test } from "bun:test";
import { changeSummary } from "./change-summary";

describe("changeSummary", () => {
  test("names only what happened", () => {
    expect(changeSummary({ added: 3, removed: 1, changed: 0 })).toBe("3 blocks added, 1 removed");
    expect(changeSummary({ added: 0, removed: 0, changed: 1 })).toBe("1 block changed");
    expect(changeSummary({ added: 1, removed: 0, changed: 2 })).toBe("1 block added, 2 changed");
    expect(changeSummary({ added: 0, removed: 0, changed: 0 })).toBe("No changes");
  });
});
