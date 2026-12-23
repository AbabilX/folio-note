import { describe, expect, test } from "bun:test";
import type { FieldRef } from "./field-ref";
import { findColumn, listColumns } from "./field-ref";
import { cellText, parseCellText } from "./cell-text";
import { FIELDS, makeRow } from "./test-fixtures";

const columns = listColumns(FIELDS);
const column = (ref: FieldRef) => findColumn(columns, ref)!;
const TODAY = "2026-12-24";
const read = (ref: FieldRef, text: string) => parseCellText(column(ref), text, TODAY);

describe("cellText", () => {
  test("shows every kind as plain text", () => {
    const row = makeRow(1, "Trip", {
      status: "doing",
      date: "2026-01-02",
      tags: ["home", "work"],
      url: "https://a.com",
      values: { 1: "<b>hi</b>", 2: "-12.5", 3: "2", 4: "[2,1]", 5: "2026-02-03", 6: "1", 7: "https://b.com" },
    });
    const texts = columns.filter(({ ref }) => ref !== "edited").map((one) => cellText(row, one));
    expect(texts).toEqual(["Trip", "In progress", "2026-01-02", "home, work", "https://a.com", "<b>hi</b>", "-12.5", "Low", "Green, Red", "2026-02-03", "Yes", "https://b.com"]);
  });

  test("an empty cell is empty text", () => {
    expect(columns.filter(({ ref }) => ref !== "edited").map((one) => cellText(makeRow(1, ""), one)).join("")).toBe("");
  });
});

describe("parseCellText", () => {
  test("empty text clears every kind", () => {
    for (const { ref } of columns.filter(({ kind }) => kind !== "edited")) expect(read(ref, " ")).toBeNull();
  });

  test("reads what cellText wrote", () => {
    expect(read("status", "in progress")).toBe("doing");
    expect(read("tags", "home, work, HOME")).toBe('["home","work"]');
    expect(read("f:3", "low")).toBe("2");
    expect(read("f:4", "Green, Red")).toBe("[2,1]");
    expect(read("f:6", "Yes")).toBe("1");
    expect(read("f:6", "FALSE")).toBeNull();
    expect(read("f:2", "1,200")).toBe("1200");
    expect(read("f:7", "example.com")).toBe("https://example.com");
  });

  test("dates can be written in words", () => {
    expect(read("date", "2027-01-05")).toBe("2027-01-05");
    expect(read("f:5", "tomorrow")).toBe("2026-12-25");
    expect(read("f:5", "Jan 2, 2027")).toBe("2027-01-02");
  });

  test("text that does not fit the kind is refused", () => {
    expect(read("status", "later")).toBeUndefined();
    expect(read("f:2", "many")).toBeUndefined();
    expect(read("f:3", "Middle")).toBeUndefined();
    expect(read("f:4", "Red, Pink")).toBeUndefined();
    expect(read("f:5", "someday")).toBeUndefined();
    expect(read("f:6", "maybe")).toBeUndefined();
    expect(read("url", "javascript:alert(1)")).toBeUndefined();
    expect(read("edited", "2026-01-01")).toBeUndefined();
  });

  test("a title is one line", () => {
    expect(read("title", "a\nb")).toBe("a b");
  });
});
