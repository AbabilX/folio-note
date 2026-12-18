import { describe, expect, test } from "bun:test";
import { parseBlocks, parseInline } from "./markdown";

describe("parseBlocks", () => {
  test("headings, paragraphs and rules", () => {
    expect(parseBlocks("# Title\n\nSome text\nmore\n\n---")).toEqual([
      { type: "heading", level: 1, text: "Title" },
      { type: "paragraph", text: "Some text\nmore" },
      { type: "rule" },
    ]);
  });

  test("lists, task lists and ordered lists", () => {
    expect(parseBlocks("- a\n- [x] b\n- [ ] c\n\n1. one\n2. two")).toEqual([
      { type: "list", ordered: false, items: [{ text: "a", checked: null }, { text: "b", checked: true }, { text: "c", checked: false }] },
      { type: "list", ordered: true, items: [{ text: "one", checked: null }, { text: "two", checked: null }] },
    ]);
  });

  test("code fences keep text exactly, even html", () => {
    expect(parseBlocks("```js\n<script>x</script>\n```")).toEqual([{ type: "code", text: "<script>x</script>" }]);
  });

  test("an unclosed fence runs to the end", () => {
    expect(parseBlocks("```\nhalf")).toEqual([{ type: "code", text: "half" }]);
  });

  test("quotes and tables", () => {
    expect(parseBlocks("> said\n\n| A | B |\n|---|---|\n| 1 | 2 |")).toEqual([
      { type: "quote", text: "said" },
      { type: "table", rows: [["A", "B"], ["1", "2"]] },
    ]);
  });
});

describe("parseInline", () => {
  test("bold, italic, code and links", () => {
    expect(parseInline("a **b** *c* `d` [e](https://x.y)")).toEqual([
      { type: "text", text: "a " },
      { type: "strong", text: "b" },
      { type: "text", text: " " },
      { type: "em", text: "c" },
      { type: "text", text: " " },
      { type: "code", text: "d" },
      { type: "text", text: " " },
      { type: "link", text: "e", href: "https://x.y" },
    ]);
  });

  test("html stays plain text", () => {
    expect(parseInline("<img src=x onerror=alert(1)>")).toEqual([{ type: "text", text: "<img src=x onerror=alert(1)>" }]);
  });
});
