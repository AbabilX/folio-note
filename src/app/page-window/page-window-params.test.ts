import { describe, expect, test } from "bun:test";
import { pageWindowParams } from "./page-window-params";

describe("pageWindowParams", () => {
  test("reads the page and space from the address", () => {
    expect(pageWindowParams("?page=12&space=3")).toEqual({ pageId: 12, spaceId: 3 });
  });

  test("the main window has no page", () => {
    expect(pageWindowParams("")).toBeNull();
    expect(pageWindowParams("?page=abc&space=1")).toBeNull();
    expect(pageWindowParams("?page=4")).toBeNull();
  });
});
