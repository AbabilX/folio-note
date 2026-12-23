import { describe, expect, test } from "bun:test";
import { EMPTY_PROPERTIES, addTags, applyChange, isEmptyProperties } from "./properties-model";

describe("addTags", () => {
  test("trims, drops one leading # and collapses inner spaces", () => {
    expect(addTags([], "  ##big   plan  ")).toEqual(["#big plan"]);
  });

  test("takes several comma or line separated tags", () => {
    expect(addTags(["a"], "b, c\nd,,")).toEqual(["a", "b", "c", "d"]);
  });

  test("the same tag in another letter case is not added twice", () => {
    expect(addTags(["Work"], "work, WORK, বাংলা, বাংলা")).toEqual(["Work", "বাংলা"]);
  });

  test("is null when there is nothing new", () => {
    expect(addTags(["Work"], "  # ")).toBeNull();
    expect(addTags(["Work"], "work")).toBeNull();
  });
});

describe("applyChange", () => {
  const full = { tags: ["a"], status: "todo" as const, date: "2026-01-02", url: "https://a.com/" };

  test("a field that is left out stays", () => {
    expect(applyChange(full, { status: "done" })).toEqual({ ...full, status: "done" });
  });

  test("empty values clear", () => {
    expect(applyChange(full, { tags: [], status: "", date: "", url: "" })).toEqual(EMPTY_PROPERTIES);
  });

  test("knows when nothing is set", () => {
    expect(isEmptyProperties(EMPTY_PROPERTIES)).toBe(true);
    expect(isEmptyProperties(full)).toBe(false);
  });
});

describe("addTags with Bangla", () => {
  test("the other Unicode form is not added twice", () => {
    expect(addTags(["\u09AC\u09BE\u09DC\u09BF"], "\u09AC\u09BE\u09A1\u09BC\u09BF")).toBeNull();
  });
});
