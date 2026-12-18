import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { GALLERY_ICONS } from "./icon-gallery";
import { ICON_COLORS } from "./icon-colors";

const RUST_LIST = join(import.meta.dir, "../../../../crates/cairn-store/src/icon_gallery.rs");

function rustArray(source: string, constName: string): string[] {
  const start = source.indexOf(`pub const ${constName}`);
  const body = source.slice(source.indexOf("[", source.indexOf("=", start)) + 1, source.indexOf("];", start));
  return [...body.matchAll(/"([^"]+)"/g)].map((match) => match[1]);
}

describe("gallery lists", () => {
  const rust = readFileSync(RUST_LIST, "utf8");

  test("icon names match the Rust store", () => {
    expect(GALLERY_ICONS.map((entry) => entry.name)).toEqual(rustArray(rust, "ICON_NAMES"));
  });

  test("colors match the Rust store", () => {
    expect(ICON_COLORS.map((color) => color.name)).toEqual(rustArray(rust, "ICON_COLORS"));
  });

  test("every entry has an icon and search words", () => {
    for (const entry of GALLERY_ICONS) {
      expect(entry.icon).toBeDefined();
      expect(entry.words.length).toBeGreaterThan(0);
    }
  });
});
