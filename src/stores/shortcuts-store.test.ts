import { beforeEach, describe, expect, test } from "bun:test";
import { useShortcutsStore } from "./shortcuts-store";

beforeEach(() => useShortcutsStore.getState().resetAll());

describe("shortcuts store", () => {
  test("setCombo saves an override and resetOne removes it", () => {
    useShortcutsStore.getState().setCombo("toggle-sidebar", "shift+mod+j");
    expect(useShortcutsStore.getState().overrides).toEqual({ "toggle-sidebar": "Mod+Shift+J" });
    useShortcutsStore.getState().resetOne("toggle-sidebar");
    expect(useShortcutsStore.getState().overrides).toEqual({});
  });

  test("setting the default combo stores nothing", () => {
    useShortcutsStore.getState().setCombo("toggle-sidebar", "Mod+Shift+\\");
    expect(useShortcutsStore.getState().overrides).toEqual({});
  });

  test("an invalid combo is ignored", () => {
    useShortcutsStore.getState().setCombo("toggle-sidebar", "banana");
    expect(useShortcutsStore.getState().overrides).toEqual({});
  });

  test("disable stores none and resetAll clears everything", () => {
    useShortcutsStore.getState().disable("move-page");
    useShortcutsStore.getState().setCombo("rename-page", "Mod+Alt+R");
    expect(useShortcutsStore.getState().overrides["move-page"]).toBe("none");
    useShortcutsStore.getState().resetAll();
    expect(useShortcutsStore.getState().overrides).toEqual({});
  });
});
