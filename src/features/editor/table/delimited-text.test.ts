import { describe, expect, test } from "bun:test";
import { parseDelimitedTable } from "./delimited-text";

describe("parseDelimitedTable", () => {
  test("reads tab separated rows from a spreadsheet", () => {
    expect(parseDelimitedTable("Fruit\tPrice\tনোট\nApple\t3\tলাল\n")).toEqual([["Fruit", "Price", "নোট"], ["Apple", "3", "লাল"]]);
  });

  test("handles Windows line endings and pads short rows", () => {
    expect(parseDelimitedTable("a\tb\tc\r\nd\te\r\n")).toEqual([["a", "b", "c"], ["d", "e", ""]]);
  });

  test("reads quoted cells with tabs, line breaks and quotes inside", () => {
    expect(parseDelimitedTable('"x\ty"\t"two\nlines"\n"say ""hi"""\tz')).toEqual([["x\ty", "two\nlines"], ['say "hi"', "z"]]);
  });

  test("reads comma separated values with the same number of fields", () => {
    expect(parseDelimitedTable('name,age\nAda,36\n"Smith, Jo",41')).toEqual([["name", "age"], ["Ada", "36"], ["Smith, Jo", "41"]]);
  });

  test("ordinary sentences with commas are not a table", () => {
    expect(parseDelimitedTable("Hello, world\nHow are you, friend")).toBeNull();
    expect(parseDelimitedTable("a,b\nc,d,e")).toBeNull();
  });

  test("a single line or plain text is not a table", () => {
    expect(parseDelimitedTable("a\tb")).toBeNull();
    expect(parseDelimitedTable("just text\nmore text")).toBeNull();
    expect(parseDelimitedTable("")).toBeNull();
  });

  test("a line without a tab means it is not a spreadsheet copy", () => {
    expect(parseDelimitedTable("a\tb\nplain line")).toBeNull();
  });

  test("huge pastes stay plain text", () => {
    const wide = Array.from({ length: 2 }, () => Array.from({ length: 60 }, () => "x").join("\t")).join("\n");
    expect(parseDelimitedTable(wide)).toBeNull();
    const tall = Array.from({ length: 600 }, () => "a\tb").join("\n");
    expect(parseDelimitedTable(tall)).toBeNull();
  });
});
