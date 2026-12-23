import { describe, expect, test } from "bun:test";
import { defaultSaveSpace, isPreviewWindow, savedPageTarget } from "./preview-model";

const spaces = [
  { id: 4, name: "Home", icon: "", position: 0, theme: "" },
  { id: 9, name: "Work", icon: "", position: 1, theme: "" },
];

describe("isPreviewWindow", () => {
  test("a preview window carries its number in the address", () => {
    expect(isPreviewWindow("?preview=3")).toBe(true);
  });

  test("other windows are not previews", () => {
    for (const search of ["", "?page=1&space=2", "?preview=", "?preview=abc", "?preview=-1", "?capture=1"]) {
      expect(isPreviewWindow(search)).toBe(false);
    }
  });
});

describe("defaultSaveSpace", () => {
  test("the space the main window shows comes first", () => {
    expect(defaultSaveSpace(spaces, 9)).toBe(9);
  });

  test("falls back to the first space when the shown one is unknown or gone", () => {
    expect(defaultSaveSpace(spaces, null)).toBe(4);
    expect(defaultSaveSpace(spaces, 77)).toBe(4);
  });

  test("no spaces means nowhere to save", () => {
    expect(defaultSaveSpace([], 9)).toBeNull();
  });
});

describe("savedPageTarget", () => {
  test("reads the space and page from the event", () => {
    expect(savedPageTarget({ space_id: 2, node_id: 30 })).toEqual({ spaceId: 2, nodeId: 30 });
  });

  test("ignores anything else", () => {
    for (const payload of [null, "x", {}, { space_id: "2", node_id: 3 }, { space_id: 2 }, { space_id: 1.5, node_id: 2 }]) {
      expect(savedPageTarget(payload)).toBeNull();
    }
  });
});
