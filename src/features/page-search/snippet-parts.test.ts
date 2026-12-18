import { describe, expect, test } from "bun:test";
import { snippetParts } from "./snippet-parts";

describe("snippetParts", () => {
  test("splits marked words from plain text", () => {
    expect(snippetParts("buy \u0001fresh\u0002 mangoes")).toEqual([
      { text: "buy ", matched: false },
      { text: "fresh", matched: true },
      { text: " mangoes", matched: false },
    ]);
  });

  test("keeps Bangla and several marks", () => {
    expect(snippetParts("\u0001সোনার\u0002 ও \u0001বাংলা\u0002")).toEqual([
      { text: "সোনার", matched: true },
      { text: " ও ", matched: false },
      { text: "বাংলা", matched: true },
    ]);
  });

  test("turns line breaks into spaces and drops empty parts", () => {
    expect(snippetParts("one\ntwo")).toEqual([{ text: "one two", matched: false }]);
    expect(snippetParts("")).toEqual([]);
  });

  test("an unclosed mark still shows its text", () => {
    expect(snippetParts("a \u0001b")).toEqual([
      { text: "a ", matched: false },
      { text: "b", matched: true },
    ]);
  });
});
