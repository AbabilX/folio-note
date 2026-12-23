import { describe, expect, test } from "bun:test";
import { pasteReport } from "./paste-cells";

describe("pasteReport", () => {
  test("says nothing when everything fitted", () => {
    expect(pasteReport({ added: 0, skipped: 0, left: 0 })).toBeNull();
  });

  test("counts new rows and cells that were left as they were", () => {
    expect(pasteReport({ added: 1, skipped: 0, left: 0 })).toBe("1 row added");
    expect(pasteReport({ added: 3, skipped: 2, left: 0 })).toBe("3 rows added. 2 values did not fit and were left out");
    expect(pasteReport({ added: 500, skipped: 0, left: 20 })).toBe("500 rows added. 20 more rows were not pasted");
  });
});
