import { describe, expect, test } from "bun:test";
import { parsePageContent } from "./parse-page-content";

describe("parsePageContent", () => {
  test("empty string is an empty page", () => expect(parsePageContent("")).toBeNull());
  test("broken json is an empty page", () => expect(parsePageContent("{oops")).toBeNull());
  test("json that is not a doc is an empty page", () =>
    expect(parsePageContent('{"type":"paragraph"}')).toBeNull());
  test("a doc is returned", () => {
    const doc = { type: "doc", content: [{ type: "paragraph" }] };
    expect(parsePageContent(JSON.stringify(doc))).toEqual(doc);
  });
});
