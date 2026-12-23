import { describe, expect, test } from "bun:test";
import { readTagQuery, tagView } from "./tag-query";

const tags = [{ tag: "Work", count: 3 }, { tag: "workshop", count: 2 }, { tag: "home", count: 1 }];

describe("readTagQuery", () => {
  test("only a query starting with # is a tag query", () => {
    expect(readTagQuery("work #1")).toBeNull();
    expect(readTagQuery("")).toBeNull();
    expect(readTagQuery("#")).toBe("");
    expect(readTagQuery("  #Big   plan ")).toBe("big plan");
  });
});

describe("tagView", () => {
  test("a lone # lists every tag", () => {
    expect(tagView(tags, "")).toEqual({ tags, chosen: null });
  });

  test("a part of a name lists the matching tags", () => {
    expect(tagView(tags, "wor").tags.map((item) => item.tag)).toEqual(["Work", "workshop"]);
  });

  test("a full name picks that tag, whatever its letter case", () => {
    expect(tagView(tags, "work")).toEqual({ tags: [], chosen: "Work" });
  });

  test("an unknown name lists nothing", () => {
    expect(tagView(tags, "zzz")).toEqual({ tags: [], chosen: null });
  });
});

describe("tagView with Bangla", () => {
  const composed = "\u09AC\u09BE\u09DC\u09BF";
  const decomposed = "\u09AC\u09BE\u09A1\u09BC\u09BF";

  test("both Unicode forms of a tag are the same tag", () => {
    for (const [stored, typed] of [[composed, decomposed], [decomposed, composed]]) {
      const found = [{ tag: stored, count: 2 }];
      expect(tagView(found, typed)).toEqual({ tags: [], chosen: stored });
      expect(tagView(found, typed.slice(0, -1)).tags).toEqual(found);
    }
  });
});
