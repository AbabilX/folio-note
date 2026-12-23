import { describe, expect, test } from "bun:test";
import { suggestTags, tagKeyAction } from "./tag-input-model";

const key = (name: string, extra: { isComposing?: boolean; keyCode?: number } = {}) => ({ key: name, isComposing: false, keyCode: 0, ...extra });

describe("tagKeyAction", () => {
  test("Enter and comma add", () => {
    expect(tagKeyAction(key("Enter"), "a")).toBe("commit");
    expect(tagKeyAction(key(","), "a")).toBe("commit");
  });

  test("Backspace removes the last tag only when the box is empty", () => {
    expect(tagKeyAction(key("Backspace"), "")).toBe("remove-last");
    expect(tagKeyAction(key("Backspace"), "a")).toBeNull();
  });

  test("arrows move through suggestions", () => {
    expect(tagKeyAction(key("ArrowDown"), "")).toBe("next");
    expect(tagKeyAction(key("ArrowUp"), "")).toBe("previous");
  });

  test("does nothing while an input method is composing", () => {
    expect(tagKeyAction(key("Enter", { isComposing: true }), "ka")).toBeNull();
    expect(tagKeyAction(key("Enter", { keyCode: 229 }), "ka")).toBeNull();
    expect(tagKeyAction(key("Backspace", { isComposing: true }), "")).toBeNull();
  });
});

describe("suggestTags", () => {
  const all = [{ tag: "Work", count: 3 }, { tag: "homework", count: 2 }, { tag: "Home", count: 1 }];

  test("matches any case, keeps the order and hides chosen tags", () => {
    expect(suggestTags(all, ["work"], "WO")).toEqual(["homework"]);
    expect(suggestTags(all, [], "#ho")).toEqual(["homework", "Home"]);
  });

  test("an empty box offers the most used ones, at most six", () => {
    const many = Array.from({ length: 9 }, (_, index) => ({ tag: `t${index}`, count: 1 }));
    expect(suggestTags(many, [], "")).toHaveLength(6);
  });
});

describe("Bangla forms and held keys", () => {
  const composed = "\u09AC\u09BE\u09DC\u09BF";
  const decomposed = "\u09AC\u09BE\u09A1\u09BC\u09BF";

  test("one Unicode form suggests the other and hides it once chosen", () => {
    expect(suggestTags([{ tag: composed, count: 1 }], [], decomposed)).toEqual([composed]);
    expect(suggestTags([{ tag: composed, count: 1 }], [decomposed], "")).toEqual([]);
  });

  test("a held Backspace does not remove saved tags", () => {
    expect(tagKeyAction({ ...key("Backspace"), repeat: true }, "")).toBeNull();
  });
});
