import { describe, expect, test } from "bun:test";
import { SHORTCUT_ACTIONS, findAction } from "./actions";
import { normalizeCombo } from "./combo";
import { reservedReason } from "./reserved";
import { matchesCombo } from "./combo";

describe("shortcut defaults", () => {
  test("no two actions start on the same combo", () => {
    const combos = SHORTCUT_ACTIONS.map((action) => normalizeCombo(action.defaultCombo));
    expect(new Set(combos).size).toBe(combos.length);
  });

  test("no default takes a combo the editor or the system needs", () => {
    const taken = SHORTCUT_ACTIONS.filter((action) => reservedReason(action.defaultCombo, action.id) !== null);
    expect(taken.map((action) => action.id)).toEqual([]);
  });

  test.each([
    ["new-page", "N", false],
    ["new-folder", "N", true],
    ["toggle-sidebar", "B", false],
    ["toggle-agent-panel", "L", false],
    ["quick-switcher", "K", false],
    ["find-in-page", "F", false],
    ["switch-space", "K", true],
  ])("%s has the requested Mac and Windows binding", (id, letter, shiftKey) => {
    const combo = findAction(id)?.defaultCombo ?? "";
    for (const mac of [true, false]) {
      const event = { key: letter.toLowerCase(), code: `Key${letter}`, metaKey: mac, ctrlKey: !mac, altKey: false, shiftKey };
      expect(matchesCombo(event, combo, mac)).toBe(true);
      expect(matchesCombo(event, combo, !mac)).toBe(false);
    }
  });

  test("the daily note and template picker can be rebound like any action", () => {
    expect(findAction("open-daily-note")?.defaultCombo).toBe("Mod+Shift+D");
    expect(findAction("new-from-template")?.group).toBe("General");
  });
});
