import { describe, expect, test } from "bun:test";
import { effectiveBindings, effectiveCombo, findConflict } from "../../../../lib/shortcuts/bindings";

describe("inline AI edit shortcut", () => {
  test("defaults to Mod+J so Mod+K stays the quick switcher and Mod+I stays italic", () => {
    expect(effectiveCombo({}, "inline-ai-edit")).toBe("Mod+J");
    expect(findConflict("Mod+J", "inline-ai-edit", effectiveBindings({}))).toBeNull();
  });

  test("can be rebound", () => {
    expect(effectiveCombo({ "inline-ai-edit": "Mod+Shift+K" }, "inline-ai-edit")).toBe("Mod+Shift+K");
  });
});
