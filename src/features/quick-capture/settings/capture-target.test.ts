import { describe, expect, test } from "bun:test";
import { chooseTargetSpace, needsDefaultSave } from "./capture-target";

const spaces = [{ id: 1 }, { id: 2 }, { id: 3 }];

describe("chooseTargetSpace", () => {
  test("keeps the saved space when it still exists", () => {
    expect(chooseTargetSpace(3, 2, spaces)).toBe(3);
  });

  test("uses the active space when nothing is saved", () => {
    expect(chooseTargetSpace(null, 2, spaces)).toBe(2);
  });

  test("uses the first space when nothing is saved and no space is active", () => {
    expect(chooseTargetSpace(null, null, spaces)).toBe(1);
  });

  test("a saved space that was deleted falls back to the active one, then the first", () => {
    expect(chooseTargetSpace(9, 2, spaces)).toBe(2);
    expect(chooseTargetSpace(9, null, spaces)).toBe(1);
  });

  test("no spaces at all gives nothing", () => {
    expect(chooseTargetSpace(null, null, [])).toBeNull();
  });
});

describe("needsDefaultSave", () => {
  test("saves the default once, only while nothing is saved and an active space is known", () => {
    expect(needsDefaultSave(null, 2)).toBe(true);
    expect(needsDefaultSave(1, 2)).toBe(false);
    expect(needsDefaultSave(null, null)).toBe(false);
  });
});
