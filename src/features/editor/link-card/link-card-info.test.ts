import { describe, expect, test } from "bun:test";
import { linkCardInfo } from "./link-card-info";

describe("linkCardInfo", () => {
  test("uses the link text as the title and the host as the domain", () => {
    expect(linkCardInfo("https://www.example.com/docs", "Example docs")).toEqual({
      href: "https://www.example.com/docs",
      title: "Example docs",
      domain: "example.com",
    });
  });

  test("a bare URL shows its path as the title", () => {
    expect(linkCardInfo("https://example.com/docs/intro", "https://example.com/docs/intro")?.title).toBe("/docs/intro");
  });

  test("a bare URL with no path shows the domain as the title", () => {
    expect(linkCardInfo("https://example.com", "https://example.com")?.title).toBe("example.com");
    expect(linkCardInfo("https://example.com/", "https://example.com")?.title).toBe("example.com");
  });

  test("decodes a percent-encoded path so Bangla reads well", () => {
    const href = "https://bn.wikipedia.org/wiki/%E0%A6%AC%E0%A6%BE%E0%A6%82%E0%A6%B2%E0%A6%BE";
    expect(linkCardInfo(href, href)?.title).toBe("/wiki/বাংলা");
  });

  test("shows a punycode domain in its own script", () => {
    expect(linkCardInfo("https://xn--54b7fta0cc.com/", "বাংলা")?.domain).toBe("বাংলা.com");
  });

  test("only http and https links get a card", () => {
    const refused = [
      "javascript:alert(1)",
      "JavaScript:alert(1)",
      "data:text/html,hi",
      "file:///etc/passwd",
      "folio://page/4",
      "mailto:a@b.c",
      "ftp://example.com",
      "not a url",
      "",
      "https://",
    ];
    for (const href of refused) expect(linkCardInfo(href, "x")).toBeNull();
  });

  test("the domain is the real host even with a fake user part", () => {
    expect(linkCardInfo("https://bank.com@evil.test/login", "bank.com")?.domain).toBe("evil.test");
  });

  test("blank link text falls back to the path", () => {
    expect(linkCardInfo("https://example.com/a", "   ")?.title).toBe("/a");
  });
});
