import { describe, expect, test } from "bun:test";
import { itemLink, itemOfLink } from "./item-link";

describe("item links of a shared folder", () => {
  test("an address names one item and is read back", () => {
    for (const index of [0, 1, 4]) expect(itemOfLink(itemLink(index), 5)).toBe(index);
  });

  test("an item that is not there is no link", () => {
    expect(itemOfLink(itemLink(3), 3)).toBeNull();
    expect(itemOfLink(itemLink(0), 0)).toBeNull();
  });

  test("nothing else is an item link", () => {
    const bad = [
      "folio://item/", "folio://item/01", "folio://item/-1", "folio://item/1.0", "folio://item/1/", "folio://item/1?x", "folio://item/1#a", " folio://item/1",
      "folio://item/1\n", "FOLIO://item/1", "folio://item/1e0", "folio://item/১", "folio://page/1", "cairn://item/1", "https://item/1", "javascript:1", "", null, undefined, 1, {},
      ["folio://item/1"],
    ];
    for (const link of bad) expect(itemOfLink(link, 5)).toBeNull();
  });
});
