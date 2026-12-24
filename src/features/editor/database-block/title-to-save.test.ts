import { describe, expect, test } from "bun:test";
import { titleToSave } from "./title-to-save";

describe("titleToSave", () => {
  test("a changed title is trimmed and saved", () => {
    expect(titleToSave("  Reading list ", "Untitled")).toBe("Reading list");
    expect(titleToSave("কাজের তালিকা", "Untitled")).toBe("কাজের তালিকা");
  });

  test("nothing is saved when the title is the same", () => {
    expect(titleToSave("Plan", "Plan")).toBeNull();
    expect(titleToSave(" Plan ", "Plan")).toBeNull();
  });

  test("an emptied title becomes Untitled once", () => {
    expect(titleToSave("   ", "Plan")).toBe("Untitled");
    expect(titleToSave("", "Untitled")).toBeNull();
  });
});
