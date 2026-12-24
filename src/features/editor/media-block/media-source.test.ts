import { expect, test } from "bun:test";
import { mediaSource } from "./media-source";

test("a video starts a moment in, so its first picture shows before playing", () => {
  expect(mediaSource("asset://localhost/files/a.mp4", "video")).toBe("asset://localhost/files/a.mp4#t=0.001");
});

test("sound files keep their plain address", () => {
  expect(mediaSource("asset://localhost/files/a.mp3", "audio")).toBe("asset://localhost/files/a.mp3");
});
