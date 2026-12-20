import { describe, expect, test } from "bun:test";
import { SHORTCUT_ACTIONS, findAction } from "./actions";
import { normalizeCombo } from "./combo";
import { reservedReason } from "./reserved";

describe("shortcut defaults", () => {
  test("no two actions start on the same combo", () => {
    const combos = SHORTCUT_ACTIONS.map((action) => normalizeCombo(action.defaultCombo));
    expect(new Set(combos).size).toBe(combos.length);
  });

  test("no default takes a combo the editor or the system needs", () => {
    const taken = SHORTCUT_ACTIONS.filter((action) => reservedReason(action.defaultCombo) !== null);
    expect(taken.map((action) => action.id)).toEqual([]);
  });

  test("the sidebar no longer steals bold", () => {
    expect(findAction("toggle-sidebar")?.defaultCombo).toBe("Mod+Shift+\\");
  });

  test("the daily note and template picker can be rebound like any action", () => {
    expect(findAction("open-daily-note")?.defaultCombo).toBe("Mod+Shift+D");
    expect(findAction("new-from-template")?.group).toBe("General");
  });
});
