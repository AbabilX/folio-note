import { describe, expect, test } from "bun:test";
import { EMOJI_CHOICES } from "./emoji-choices";
import { EMOJI_NAMES } from "./emoji-names";
import { filterEmojis } from "./emoji-search";

describe("filterEmojis", () => {
  test("an empty query keeps every emoji", () => {
    expect(filterEmojis("  ")).toEqual(EMOJI_CHOICES);
  });

  test("matches by name or keyword, ignoring case", () => {
    expect(filterEmojis("ROCK")).toEqual(["🚀"]);
    expect(filterEmojis("home")).toEqual(["🏠"]);
  });

  test("returns nothing when no name matches", () => {
    expect(filterEmojis("zzz")).toEqual([]);
  });

  test("every emoji has a name", () => {
    for (const emoji of EMOJI_CHOICES) expect(EMOJI_NAMES[emoji]).toBeTruthy();
  });
});
