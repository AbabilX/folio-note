import { describe, expect, test } from "bun:test";
import { filterSlashItems } from "../slash-menu/slash-items";

describe("finding the File item for sound and film", () => {
  test("media words lead to it", () => {
    for (const word of ["mp3", "mp4", "audio", "video", "music"]) expect(filterSlashItems(word).map((item) => item.id)).toContain("file");
  });
});
