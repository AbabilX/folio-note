import { describe, expect, test } from "bun:test";
import { Note01Icon, Rocket01Icon } from "@hugeicons/core-free-icons";
import { galleryIconValue, iconFromValue, imageIconValue, parseGalleryIcon, parseImageIcon } from "./parse-icon";
import { colorCss } from "./icon-colors";

describe("parseGalleryIcon", () => {
  test("reads a name and a color", () => {
    expect(parseGalleryIcon("hi:Rocket01:blue")).toEqual({ name: "Rocket01", color: "blue" });
  });

  test("refuses names and colors outside the lists", () => {
    expect(parseGalleryIcon("hi:Nope:blue")).toBeNull();
    expect(parseGalleryIcon("hi:Rocket01:black")).toBeNull();
    expect(parseGalleryIcon("hi:Rocket01")).toBeNull();
    expect(parseGalleryIcon("hi:Rocket01:blue:x")).toBeNull();
    expect(parseGalleryIcon("hi:constructor:blue")).toBeNull();
    expect(parseGalleryIcon("hi:toString:red")).toBeNull();
    expect(parseGalleryIcon(" hi:Rocket01:blue")).toBeNull();
    expect(parseGalleryIcon("🚀")).toBeNull();
  });

  test("writes the stored form", () => {
    expect(galleryIconValue("Rocket01", "pink")).toBe("hi:Rocket01:pink");
  });
});

describe("iconFromValue", () => {
  test("an emoji stays an emoji", () => {
    expect(iconFromValue("🌱", Note01Icon)).toEqual({ emoji: "🌱" });
  });

  test("a gallery value becomes a colored icon", () => {
    expect(iconFromValue("hi:Rocket01:teal", Note01Icon)).toEqual({ icon: Rocket01Icon, color: colorCss("teal") });
  });

  test("empty or broken gallery values fall back", () => {
    expect(iconFromValue("", Note01Icon)).toEqual({ icon: Note01Icon });
    expect(iconFromValue("hi:Nope:teal", Note01Icon)).toEqual({ icon: Note01Icon });
  });
});

const SHA = "ab".repeat(32);

describe("image icons", () => {
  test("an img value becomes an image with its fallback", () => {
    expect(iconFromValue(`img:${SHA}`, Note01Icon)).toEqual({ imageId: SHA, fallback: Note01Icon });
    expect(imageIconValue(SHA)).toBe(`img:${SHA}`);
    expect(parseImageIcon(`img:${SHA}`)).toBe(SHA);
  });

  test("broken img values fall back to the default icon", () => {
    for (const value of ["img:", "img:abc", `img:${SHA.toUpperCase()}`, `img:${SHA}x`, `img:../${SHA}`]) {
      expect(parseImageIcon(value)).toBeNull();
      expect(iconFromValue(value, Note01Icon)).toEqual({ icon: Note01Icon });
    }
  });
});
