import { describe, expect, test } from "bun:test";
import { sharedLinkIn } from "./shared-link";

const ADDRESS = "https://docs.ababilx.com/abcdefghjk";

describe("sharedLinkIn", () => {
  test("finds a link to our site in any of its shapes", () => {
    const good = [
      "https://docs.ababilx.com/abcdefghjk",
      " docs.ababilx.com/abcdefghjk\n",
      "docs.ababilx.com/abcdefghjk/",
      "https://docs.ababilx.com/abcdefghjk/?from=mail#top",
      "HTTPS://DOCS.ABABILX.COM/abcdefghjk",
      "https://docs.ababilx.com:443/abcdefghjk",
      "folionote://share/abcdefghjk",
      "  folionote://share/abcdefghjk  ",
    ];
    for (const text of good) expect([text, sharedLinkIn(text)]).toEqual([text, ADDRESS]);
  });

  test("refuses evil links and everything else", () => {
    const evil = [
      "http://docs.ababilx.com/abcdefghjk", "https://docs.ababilx.com.evil.com/abcdefghjk", "https://evil.com/docs.ababilx.com/abcdefghjk",
      "https://docs.ababilx.com@evil.com/abcdefghjk", "https://docs.ababilx.com:8443/abcdefghjk", "https://docs.ababilx.com/a/abcdefghjk",
      "https://user@docs.ababilx.com/abcdefghjk", "https://:pw@docs.ababilx.com/abcdefghjk", "https://docs.ababilx.com/", "abcdefghjk", "file:///abcdefghjk", "",
      "https://docs.ababilx.com/abcdefghj", "https://docs.ababilx.com/abcdefghjkm", "https://docs.ababilx.com/abcdefghj1", "https://docs.ababilx.com/ABCDEFGHJK",
      "folionote://share/", "folionote://share/abcdefghjk/", "folionote://share/abcdefghjk?x=1", "folionote://share/abcdefghjk#a",
      "folionote://share/../abcdef", "folionote://shares/abcdefghjk", "folionote://x@share/abcdefghjk", "folionote:abcdefghjk", "folionote://share/abcdefghjক",
      "javascript:alert(1)//docs.ababilx.com/abcdefghjk",
    ];
    for (const text of evil) expect([text, sharedLinkIn(text)]).toEqual([text, null]);
  });

  test("a link inside other text is not one", () => {
    const inside = [
      "see https://docs.ababilx.com/abcdefghjk", "docs.ababilx.com/abcdefghjk today", "https://docs.ababilx.com/abcdefghjk# and more",
      "https://docs.ababilx.com/abcdefghjk?q=a b", "docs.ababilx.com/abcde\nfghjk", "plan docs.ababilx.com",
    ];
    for (const text of inside) expect([text, sharedLinkIn(text)]).toEqual([text, null]);
  });
});
