import { describe, expect, test } from "bun:test";
import { mailLink } from "./mail-link";

describe("mailLink", () => {
  test("accepts a mail address, with or without a subject", () => {
    expect(mailLink("mailto:me@example.com")).toBe("mailto:me@example.com");
    expect(mailLink(" MAILTO:me@example.com?subject=Hi%20there ")).toBe("MAILTO:me@example.com?subject=Hi%20there");
  });

  test("refuses anything that is not one plain address", () => {
    for (const href of ["mailto:", "mailto:nobody", "mailto:a@b@c", "mailto:a b@c.d", "mailto:@c.d", "https://a@b.c", "javascript:mailto:a@b.c", "me@example.com", ""]) {
      expect(mailLink(href)).toBeNull();
    }
  });
});
