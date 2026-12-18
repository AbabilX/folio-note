import { describe, expect, test } from "bun:test";
import type { PeachMood } from "./peach-mascot";
import { paletteFor } from "./peach-palette";

const MOODS: PeachMood[] = ["idle", "thinking", "writing", "permission"];

describe("paletteFor", () => {
  test("every mood has a distinct primary fruit body color", () => {
    const primaryColors = MOODS.map((mood) => paletteFor(mood).body[2]);
    expect(new Set(primaryColors).size).toBe(MOODS.length);
  });

  test("idle keeps the signature coral peach body palette", () => {
    const idle = paletteFor("idle");
    expect(idle.body).toEqual(["#FFE0B5", "#FFA96B", "#F9735B", "#DB4D4A"]);
  });

  test("every mood defines valid four-stop body, three-stop leaf, and two-stop sparkle gradients", () => {
    for (const mood of MOODS) {
      const palette = paletteFor(mood);
      expect(palette.body).toHaveLength(4);
      expect(palette.leaf).toHaveLength(3);
      expect(palette.spark).toHaveLength(2);
      expect(palette.bg).toHaveLength(3);
      expect(palette.cheek).toMatch(/^#[0-9A-F]{6}$/i);
      expect(palette.noteRule).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });
});
