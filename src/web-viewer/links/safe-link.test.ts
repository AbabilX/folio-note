import { describe, expect, test } from "bun:test";
import { safeLink } from "./safe-link";

describe("safeLink", () => {
  test("keeps web, mail and phone links as written", () => {
    for (const link of ["https://example.com/পথ?a=1#b", "http://example.com", "mailto:a@b.co", "tel:+8801700000000"]) {
      expect(safeLink(link)).toBe(link);
    }
  });

  test("a bare www address becomes https, as in the app", () => {
    expect(safeLink("www.example.com/a")).toBe("https://www.example.com/a");
  });

  test("everything else is refused", () => {
    const bad = [
      "javascript:alert(1)", " JaVaScRiPt:alert(1)", "java\nscript:alert(1)", "\u0001javascript:alert(1)", "data:text/html,<script>1</script>",
      "vbscript:x", "file:///etc/passwd", "blob:https://a/b", "folio://page/1", "cairn://page/1", "attachment:abc", "ftp://a.b", "sms:1",
      "/docs/x", "#top", "//evil.test", "example.com", "", null, undefined, 5, {}, ["https://a.b"],
    ];
    for (const link of bad) expect(safeLink(link)).toBeNull();
  });
});
