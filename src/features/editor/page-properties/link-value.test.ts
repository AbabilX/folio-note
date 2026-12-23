import { describe, expect, test } from "bun:test";
import { toWebLink } from "./link-value";

describe("toWebLink", () => {
  test("keeps http and https links", () => {
    expect(toWebLink("  https://example.com/a?b=1 ")).toBe("https://example.com/a?b=1");
    expect(toWebLink("http://localhost:3000")).toBe("http://localhost:3000");
  });

  test("adds https to a bare address", () => {
    expect(toWebLink("example.com/docs")).toBe("https://example.com/docs");
  });

  test("refuses other schemes, words, spaces, control characters and huge links", () => {
    const refused = ["javascript:alert(1)", "file:///etc/passwd", "mailto:a@b.com", "folio://page/1", "hello", "https://a b.com", "https://a.com/\u0007", "https://", `https://a.com/${"x".repeat(2000)}`];
    for (const value of refused) expect(toWebLink(value)).toBeNull();
  });
});

describe("toWebLink agrees with the store", () => {
  test("a bare address may carry a port", () => {
    expect(toWebLink("example.com:8080/x")).toBe("https://example.com:8080/x");
    expect(toWebLink("example.com:8080")).toBe("https://example.com:8080");
    expect(toWebLink("tel:12345")).toBeNull();
  });

  test("refuses what the store refuses, so the draft is kept", () => {
    const refused = ["https:/example.com/a", "https:example.com", "https:///example.com", "https://example.com/\u200B", "https://example.com/\u2800"];
    for (const value of refused) expect(toWebLink(value)).toBeNull();
  });
});
