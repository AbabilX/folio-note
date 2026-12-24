import { describe, expect, test } from "bun:test";
import { EMOJI_NAMES } from "../page-title/emoji-names";
import { EMOJI_LIST } from "./emoji-list";
import { exactEmoji, searchEmoji } from "./search-emoji";

const emojis = (query: string, recent: string[] = []) => searchEmoji(query, recent).map((found) => found.emoji);

describe("EMOJI_LIST", () => {
  test("has a few hundred emoji without repeats, including every page icon", () => {
    const all = EMOJI_LIST.map((entry) => entry.emoji);
    expect(all.length).toBeGreaterThan(300);
    expect(new Set(all).size).toBe(all.length);
    for (const emoji of Object.keys(EMOJI_NAMES)) expect(all).toContain(emoji);
  });

  test("every entry has lower case words", () => {
    for (const entry of EMOJI_LIST) {
      expect(entry.words.length).toBeGreaterThan(0);
      expect(entry.words.join(" ")).toBe(entry.words.join(" ").toLowerCase());
    }
  });
});

describe("searchEmoji", () => {
  test("finds by the start of an English word, ignoring case", () => {
    expect(emojis("ROCK")).toContain("🚀");
  });

  test("does not match the middle of a word", () => {
    expect(emojis("ocket")).toEqual([]);
  });

  test("finds by Bangla words", () => {
    expect(emojis("আগুন")[0]).toBe("🔥");
    expect(emojis("হাসি").length).toBeGreaterThan(0);
    expect(emojis("ভালোবাসা")).toContain("❤️");
  });

  test("an exact word comes before a longer word", () => {
    expect(emojis("car")[0]).toBe("🚗");
  });

  test("recent choices come first when the word matches", () => {
    expect(emojis("smile", ["😊", "🚀"])[0]).toBe("😊");
    expect(emojis("smile", ["🚀"])).not.toContain("🚀");
  });

  test("keeps the menu short", () => {
    expect(searchEmoji("fa", []).length).toBeLessThanOrEqual(8);
  });
});

describe("exactEmoji", () => {
  test("needs the whole word", () => {
    expect(exactEmoji("smile", [])).not.toBeNull();
    expect(exactEmoji("smil", [])).toBeNull();
    expect(exactEmoji("thumbs_up", [])).toBe("👍");
  });

  test("prefers a recent choice", () => {
    expect(exactEmoji("smile", ["😊"])).toBe("😊");
  });
});
