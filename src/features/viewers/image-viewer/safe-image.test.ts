import { describe, expect, test } from "bun:test";
import type { Attachment } from "../../../lib/types";
import { isSafeImage } from "./safe-image";

function image(name: string, mime: string): Attachment {
  return { id: "x", name, mime, size: 1, kind: "image", path: "/x" };
}

describe("isSafeImage", () => {
  test("raster images are drawn", () => {
    expect(isSafeImage(image("a.png", "image/png"))).toBe(true);
    expect(isSafeImage(image("a.JPG", "image/jpeg"))).toBe(true);
  });

  test("svg is never drawn, by name or by type", () => {
    expect(isSafeImage(image("a.svg", "image/png"))).toBe(false);
    expect(isSafeImage(image("a.png", "image/svg+xml"))).toBe(false);
  });
});
