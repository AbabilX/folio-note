import { describe, expect, test } from "bun:test";
import { reservedReason } from "./reserved";

describe("reservedReason", () => {
  test("blocks system and editing combos", () => {
    for (const combo of ["Mod+Q", "Mod+H", "Mod+M", "Mod+C", "Mod+V", "Mod+X", "Mod+Z", "Mod+A", "Mod+Tab"]) {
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
