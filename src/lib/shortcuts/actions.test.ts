import { describe, expect, test } from "bun:test";
import { SHORTCUT_ACTIONS, findAction } from "./actions";
import { normalizeCombo } from "./combo";

describe("shortcut defaults", () => {
  test("no two actions start on the same combo", () => {
    const combos = SHORTCUT_ACTIONS.map((action) => normalizeCombo(action.defaultCombo));
    expect(new Set(combos).size).toBe(combos.length);
  });

  test("the daily note and template picker can be rebound like any action", () => {
    expect(findAction("open-daily-note")?.defaultCombo).toBe("Mod+Shift+D");
    expect(findAction("new-from-template")?.group).toBe("General");
  });
});
