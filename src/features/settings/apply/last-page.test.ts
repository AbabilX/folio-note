import { describe, expect, test } from "bun:test";
import { parseLastPage } from "./last-page";

describe("parseLastPage", () => {
  test("reads a saved page", () => {
    expect(parseLastPage('{"spaceId":2,"pageId":9}')).toEqual({ spaceId: 2, pageId: 9 });
  });

  test("anything broken gives null", () => {
    expect(parseLastPage(null)).toBe(null);
    expect(parseLastPage("not json")).toBe(null);
    expect(parseLastPage('{"spaceId":"2","pageId":9}')).toBe(null);
    expect(parseLastPage("[]")).toBe(null);
  });
});
