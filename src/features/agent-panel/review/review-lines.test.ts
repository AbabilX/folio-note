import { describe, expect, test } from "bun:test";
import { blockLines, hunkLines } from "./review-lines";

const p = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const cell = (text: string, type = "tableCell") => ({ type, content: [p(text)] });
const row = (...texts: string[]) => ({ type: "tableRow", content: texts.map((text) => cell(text)) });
const table = (...rows: object[]) => ({ type: "table", content: rows });

describe("blockLines", () => {
  test("a table becomes one line per row", () => {
    expect(blockLines(table(row("Fruit", "Price"), row("Apple", "10")))).toEqual(["| Fruit | Price |", "| Apple | 10 |"]);
  });

  test("other blocks keep their text lines", () => {
    expect(blockLines(p("hello"))).toEqual(["hello"]);
  });
});

describe("hunkLines", () => {
  test("a changed table shows only the rows that changed", () => {
    const before = [table(row("Fruit", "Price"), row("Apple", "10"), row("Pear", "25"))];
    const after = [table(row("Fruit", "Price"), row("Mango", "30"), row("Pear", "25"), row("Banana", "5"))];
    expect(hunkLines(before, after)).toEqual({ removed: ["| Apple | 10 |"], added: ["| Mango | 30 |", "| Banana | 5 |"] });
  });

  test("plain blocks show every line", () => {
    expect(hunkLines([p("a")], [p("b"), p("c")])).toEqual({ removed: ["a"], added: ["b", "c"] });
  });
});
