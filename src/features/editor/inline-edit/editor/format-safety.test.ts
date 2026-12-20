import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/react";
import { cleanLeakedTags, previewText, runsSignature } from "./format-safety";

const text = (value: string, ...marks: string[]): JSONContent => ({
  type: "text",
  text: value,
  marks: marks.map((type) => ({ type })),
});

describe("runsSignature", () => {
  test("ignores how the same marked text is split into nodes", () => {
    const split = [text("ab", "bold"), text("cd", "bold")];
    const whole = [text("abcd", "bold")];
    expect(runsSignature(split)).toBe(runsSignature(whole));
  });

  test("ignores the order of marks", () => {
    expect(runsSignature([text("a", "bold", "underline")])).toBe(runsSignature([text("a", "underline", "bold")]));
  });

  test("tells different marks apart", () => {
    expect(runsSignature([text("a", "bold")])).not.toBe(runsSignature([text("a", "italic")]));
    expect(runsSignature([text("a")])).not.toBe(runsSignature([text("a", "underline")]));
  });

  test("looks inside blocks", () => {
    const paragraph = (inner: JSONContent[]): JSONContent => ({ type: "paragraph", content: inner });
    expect(runsSignature([paragraph([text("a", "bold")])])).not.toBe(runsSignature([paragraph([text("a")])]));
  });
});

describe("cleanLeakedTags", () => {
  test("removes tags the parser could not turn into marks", () => {
    const cleaned = cleanLeakedTags([text('a <mark data-color="blue">b</u>c</mark>')]);
    expect(cleaned[0].text).toBe("a bc");
  });

  test("keeps tag-like text inside code", () => {
    const code: JSONContent = { type: "text", text: "<u>x</u>", marks: [{ type: "code" }] };
    expect(cleanLeakedTags([code])[0].text).toBe("<u>x</u>");
    const block: JSONContent = { type: "codeBlock", content: [{ type: "text", text: "<u>" }] };
    expect(cleanLeakedTags([block])[0].content?.[0].text).toBe("<u>");
  });

  test("keeps ordinary angle brackets", () => {
    expect(cleanLeakedTags([text("1 < 2 and 3 > 2")])[0].text).toBe("1 < 2 and 3 > 2");
  });
});

describe("previewText", () => {
  test("hides the colour and underline tags but keeps the words", () => {
    const raw = '***<u><mark data-color="blue"><span data-color="red">typed</span></mark></u>*** now';
    expect(previewText(raw)).toBe("***typed*** now");
  });
});
