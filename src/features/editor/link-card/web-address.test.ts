import { describe, expect, test } from "bun:test";
import { webAddress } from "./web-address";

describe("webAddress", () => {
  test("keeps web links", () => {
    expect(webAddress("https://example.com/a?b=1#c")).toBe("https://example.com/a?b=1#c");
    expect(webAddress("http://example.com/")).toBe("http://example.com/");
  });

  test("a www address without https still opens", () => {
    expect(webAddress("www.example.com")).toBe("https://www.example.com/");
    expect(webAddress(" WWW.example.com/বই ")).toStartWith("https://www.example.com/");
  });

  test("file names, app links and scripts are not web links", () => {
    for (const href of ["notes.md", "report.pdf", "folio://page/1", "javascript:alert(1)", "file:///etc/passwd", "mailto:a@b.c", "www.", "www. x", "//x.com", ""]) {
      expect(webAddress(href)).toBeNull();
    }
  });
});
