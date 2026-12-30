import { describe, expect, test } from "bun:test";
import { linkClick } from "./link-click";

const page = { href: "https://example.com/a", opensSafely: true, isPageLink: true };

describe("what a click on a link does", () => {
  test("a safe link that opens a new tab is left to the browser", () => {
    expect(linkClick(page)).toEqual({ do: "follow" });
  });

  test("a safe link that would replace the note opens in a new tab", () => {
    expect(linkClick({ ...page, opensSafely: false })).toEqual({ do: "open", address: "https://example.com/a" });
  });

  test("an item link chooses the item, whatever its target says", () => {
    for (const opensSafely of [true, false]) expect(linkClick({ ...page, href: "folio://item/2", opensSafely })).toEqual({ do: "choose", item: 2 });
  });

  test("everything else does nothing", () => {
    for (const href of [null, "", "javascript:alert(1)", "folio://item/5", "folio://item/01", "folio://page/1", "folionote://share/x", "#top"]) {
      expect(linkClick({ ...page, href })).toEqual({ do: "nothing" });
    }
  });

  test("a link of a diagram cannot choose an item", () => {
    expect(linkClick({ ...page, href: "folio://item/1", isPageLink: false })).toEqual({ do: "nothing" });
  });
});
