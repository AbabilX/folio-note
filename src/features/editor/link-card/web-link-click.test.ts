import { describe, expect, test } from "bun:test";
import { clickOpensLink } from "./web-link-click";

const click = { button: 0, detail: 1, metaKey: false, ctrlKey: false };

describe("clicking a web link in a page", () => {
  test("a plain click opens it", () => {
    expect(clickOpensLink(click, false)).toBe(true);
  });

  test("selecting text over a link does not open it", () => {
    expect(clickOpensLink(click, true)).toBe(false);
  });

  test("Cmd or Ctrl opens it even with text selected", () => {
    expect(clickOpensLink({ ...click, metaKey: true }, true)).toBe(true);
    expect(clickOpensLink({ ...click, ctrlKey: true }, true)).toBe(true);
  });

  test("a double click opens it once", () => {
    expect(clickOpensLink({ ...click, detail: 2 }, false)).toBe(false);
    expect(clickOpensLink({ ...click, detail: 3, metaKey: true }, false)).toBe(false);
  });

  test("other mouse buttons do nothing", () => {
    expect(clickOpensLink({ ...click, button: 2 }, false)).toBe(false);
  });
});
