import { describe, expect, test } from "bun:test";
import { cleanOverrides, effectiveBindings, effectiveCombo, findConflict } from "./bindings";

describe("effectiveCombo", () => {
  test("falls back to the default", () => {
    expect(effectiveCombo({}, "toggle-sidebar")).toBe("Mod+B");
  });

  test("uses an override", () => {
    expect(effectiveCombo({ "toggle-sidebar": "Mod+J" }, "toggle-sidebar")).toBe("Mod+J");
  });

  test("none disables it", () => {
    expect(effectiveCombo({ "toggle-sidebar": "none" }, "toggle-sidebar")).toBeNull();
  });

  test("an existing custom binding keeps its key when a new default uses it", () => {
    const overrides = cleanOverrides({ "inline-ai-edit": "Mod+Shift+K" });
    expect(effectiveCombo(overrides, "inline-ai-edit")).toBe("Mod+Shift+K");
    expect(effectiveCombo(overrides, "switch-space")).toBeNull();
  });
});

describe("findConflict", () => {
  test("finds another action on the same combo", () => {
    expect(findConflict("Mod+K", "toggle-sidebar", effectiveBindings({}))).toBe("quick-switcher");
  });

  test("ignores the action itself and disabled ones", () => {
    expect(findConflict("Mod+B", "toggle-sidebar", effectiveBindings({}))).toBeNull();
    expect(findConflict("Mod+K", "toggle-sidebar", effectiveBindings({ "quick-switcher": "none" }))).toBeNull();
  });

  test("compares after normalizing", () => {
    expect(findConflict("shift+mod+r", "move-page", effectiveBindings({}))).toBe("rename-page");
  });
});

describe("cleanOverrides", () => {
  test("keeps known ids with valid combos or none", () => {
    expect(
      cleanOverrides({ "toggle-sidebar": "shift+mod+j", "move-page": "none", "bogus-action": "Mod+J", "rename-page": "nonsense" }),
    ).toEqual({ "toggle-sidebar": "Mod+Shift+J", "move-page": "none" });
  });

  test("drops overrides that equal the default", () => {
    expect(cleanOverrides({ "toggle-sidebar": "Mod+B" })).toEqual({});
  });

  test("drops a saved combo the editor needs, like the old sidebar Mod+B", () => {
    expect(cleanOverrides({ "toggle-sidebar": "Mod+B", "move-page": "Mod+I", "rename-page": "Mod+Z" })).toEqual({});
  });

  test("survives garbage", () => {
    expect(cleanOverrides(null)).toEqual({});
    expect(cleanOverrides("text")).toEqual({});
    expect(cleanOverrides({ "toggle-sidebar": 5 })).toEqual({});
  });
});
