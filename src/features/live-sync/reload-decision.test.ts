import { describe, expect, test } from "bun:test";
import { decideReload } from "./reload-decision";

describe("decideReload", () => {
  test("ignores a page that still matches what we last loaded or saved", () => {
    expect(decideReload({ remoteContent: "a", syncedContent: "a", hasUnsavedChanges: false })).toBe("ignore");
  });
  test("ignores an unchanged page even while the user is typing", () => {
    expect(decideReload({ remoteContent: "a", syncedContent: "a", hasUnsavedChanges: true })).toBe("ignore");
  });
  test("reloads a changed page when the user has nothing unsaved", () => {
    expect(decideReload({ remoteContent: "b", syncedContent: "a", hasUnsavedChanges: false })).toBe("reload");
  });
  test("asks when a changed page meets unsaved typing", () => {
    expect(decideReload({ remoteContent: "b", syncedContent: "a", hasUnsavedChanges: true })).toBe("ask");
  });
});
