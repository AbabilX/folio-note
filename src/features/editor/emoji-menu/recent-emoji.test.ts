import { describe, expect, test } from "bun:test";
import { addRecent, parseRecent } from "./recent-emoji";

describe("recent emoji", () => {
  test("the newest is first, without repeats", () => {
    expect(addRecent(["a", "b"], "b")).toEqual(["b", "a"]);
  });

  test("keeps at most thirty", () => {
    const many = Array.from({ length: 40 }, (_, index) => String(index));
    expect(addRecent(many, "new").length).toBe(30);
  });

  test("damaged storage gives an empty list", () => {
    expect(parseRecent("{")).toEqual([]);
    expect(parseRecent('{"a":1}')).toEqual([]);
    expect(parseRecent('["a",2]')).toEqual(["a"]);
    expect(parseRecent(null)).toEqual([]);
  });
});
