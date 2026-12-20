import { describe, expect, test } from "bun:test";
import { normalizeLinkUrl } from "./link-url";

describe("normalizeLinkUrl", () => {
  test("accepts http, https, mailto and folio page links", () => {
    expect(normalizeLinkUrl("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
    expect(normalizeLinkUrl("http://example.com")).toBe("http://example.com");
    expect(normalizeLinkUrl("mailto:me@example.com")).toBe("mailto:me@example.com");
    expect(normalizeLinkUrl("folio://page/12")).toBe("folio://page/12");
  });

  test("trims spaces and ignores letter case of the scheme", () => {
    expect(normalizeLinkUrl("  HTTPS://Example.com  ")).toBe("HTTPS://Example.com");
  });

  test("adds https to a bare web address", () => {
    expect(normalizeLinkUrl("example.com/page")).toBe("https://example.com/page");
  });

  test("turns a bare email address into a mailto link", () => {
    expect(normalizeLinkUrl("me@example.com")).toBe("mailto:me@example.com");
  });

  test("refuses dangerous or unknown schemes", () => {
    for (const bad of ["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "file:///etc/passwd", "ftp://example.com", "vbscript:x"]) {
      expect(normalizeLinkUrl(bad)).toBeNull();
    }
  });

  test("refuses empty, spaced and half-written input", () => {
    for (const bad of ["", "   ", "hello world", "https://", "http:///x", "mailto:", "folio://page/abc", "folio://other/1", "plain", "java\nscript:alert(1)"]) {
      expect(normalizeLinkUrl(bad)).toBeNull();
    }
  });
});
