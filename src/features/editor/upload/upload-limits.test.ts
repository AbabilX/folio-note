import { describe, expect, test } from "bun:test";
import { MAX_FILES_PER_BATCH, MAX_FILE_BYTES, splitByLimits } from "./upload-limits";

const file = (name: string, size = 10) => ({ name, size }) as File;

describe("splitByLimits", () => {
  test("accepts normal files in order", () => {
    const result = splitByLimits([file("a"), file("b")]);
    expect(result.accepted.map((f) => f.name)).toEqual(["a", "b"]);
    expect(result.skipped).toEqual([]);
  });

  test("skips files that are too big and names them", () => {
    const result = splitByLimits([file("a"), file("huge.bin", MAX_FILE_BYTES + 1)]);
    expect(result.accepted.map((f) => f.name)).toEqual(["a"]);
    expect(result.skipped).toEqual(["huge.bin"]);
  });

  test("skips files past the count limit", () => {
    const many = Array.from({ length: MAX_FILES_PER_BATCH + 2 }, (_, index) => file(`f${index}`));
    const result = splitByLimits(many);
    expect(result.accepted.length).toBe(MAX_FILES_PER_BATCH);
    expect(result.skipped).toEqual([`f${MAX_FILES_PER_BATCH}`, `f${MAX_FILES_PER_BATCH + 1}`]);
  });
});
