import { describe, expect, test } from "bun:test";
import { reservedReason } from "./reserved";

describe("reservedReason", () => {
  test("blocks system and editing combos", () => {
    for (const combo of ["Mod+Q", "Mod+H", "Mod+M", "Mod+C", "Mod+V", "Mod+X", "Mod+Z", "Mod+A", "Mod+Tab"]) {
      expect(reservedReason(combo)).not.toBeNull();
    }
  });

  test("blocks the editor's formatting combos", () => {
    for (const combo of ["Mod+B", "Mod+I", "Mod+U", "Mod+E", "Mod+Shift+S", "Mod+Shift+B", "Mod+Shift+H", "Mod+Shift+7", "Mod+Shift+8", "Mod+Shift+9", "Mod+Alt+0", "Mod+Alt+1", "Mod+Alt+6", "Mod+Alt+C", "Mod+Enter", "Mod+Y"]) {
      expect(reservedReason(combo)).not.toBeNull();
    }
  });

  test("allows everything else", () => {
    expect(reservedReason("Mod+Shift+P")).toBeNull();
    expect(reservedReason("Mod+K")).toBeNull();
  });

  test("shift makes it a different combo", () => {
    expect(reservedReason("Mod+Shift+C")).toBeNull();
  });
});
