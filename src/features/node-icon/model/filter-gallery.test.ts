import { describe, expect, test } from "bun:test";
import { GALLERY_ICONS } from "./icon-gallery";
import { filterGalleryIcons } from "./filter-gallery";

describe("filterGalleryIcons", () => {
  test("an empty query shows every icon", () => {
    expect(filterGalleryIcons("  ")).toHaveLength(GALLERY_ICONS.length);
  });

  test("matches search words and names, ignoring case", () => {
    const names = filterGalleryIcons("Rocket").map((entry) => entry.name);
    expect(names).toContain("Rocket01");
    expect(filterGalleryIcons("gym").map((entry) => entry.name)).toEqual(["Dumbbell01"]);
  });

  test("no match gives an empty list", () => {
    expect(filterGalleryIcons("zzzz")).toEqual([]);
  });
});
