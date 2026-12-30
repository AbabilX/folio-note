import { describe, expect, test } from "bun:test";
import type { Attachment } from "../../lib/types";
import { fileShape, shownTitle } from "./item-shape";

const file = (name: string, kind: Attachment["kind"] = "other"): Attachment => ({ id: "1", name, mime: "", size: 1, kind, path: "" });

describe("how an item is shown", () => {
  test("a file is a picture, a player, a card or lost", () => {
    expect(fileShape(null)).toBe("lost");
    expect(fileShape(file("a.png", "image"))).toBe("picture");
    expect(fileShape(file("a.mp3"))).toBe("audio");
    expect(fileShape(file("a.MP4"))).toBe("video");
    for (const name of ["a.pdf", "a.svg", "a.html", "a.png", "a"]) expect(fileShape(file(name))).toBe("card");
  });

  test("an empty title is Untitled", () => {
    expect(shownTitle("  ")).toBe("Untitled");
    expect(shownTitle("ভ্রমণ")).toBe("ভ্রমণ");
  });
});
