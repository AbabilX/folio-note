import { describe, expect, test } from "bun:test";
import { mediaTypeOf } from "./media-type";

describe("mediaTypeOf", () => {
  test("audio extensions", () => {
    for (const extension of ["mp3", "m4a", "wav", "ogg", "aac", "flac"]) expect(mediaTypeOf(`a.${extension}`)).toBe("audio");
  });

  test("video extensions, in any letter case", () => {
    for (const extension of ["mp4", "m4v", "MOV", "webm"]) expect(mediaTypeOf(`গান.${extension}`)).toBe("video");
  });

  test("everything else is not media", () => {
    for (const name of ["a.pdf", "mp3", "a.mp3.exe", "a.", "a.constructor", "a.svg"]) expect(mediaTypeOf(name)).toBeNull();
  });
});
