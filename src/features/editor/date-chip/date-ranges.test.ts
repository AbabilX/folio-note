import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { findDateRanges } from "./date-ranges";

function datesIn(...blocks: Parameters<typeof headlessEditor>) {
  return findDateRanges(headlessEditor(...blocks).state.doc).map((range) => range.date);
}

const marked = (text: string, type: string, attrs = {}) => ({ type: "paragraph", content: [{ type: "text", text, marks: [{ type, attrs }] }] });
const task = (checked: boolean, text: string) => ({ type: "taskList", content: [{ type: "taskItem", attrs: { checked }, content: [paragraph(text)] }] });

describe("dates in text", () => {
  test("finds valid dates at word edges", () => {
    expect(datesIn(paragraph("@2026-12-30 and (@2027-01-02), আজ @2026-12-24."))).toEqual(["2026-12-30", "2027-01-02", "2026-12-24"]);
  });

  test("ignores words, addresses and impossible dates", () => {
    const text = "a@2026-01-01 x.@2026-01-01 /@2026-01-01 @@2026-01-01 @2026-01-011 @2026-01-01x @2026-02-30 @2026-01-01-05 বই@2026-01-01";
    expect(datesIn(paragraph(text))).toEqual([]);
  });

  test("ignores code, code blocks and links", () => {
    const codeBlock = { type: "codeBlock", content: [{ type: "text", text: "@2026-12-30" }] };
    expect(datesIn(codeBlock, marked("@2026-12-30", "code"), marked("@2026-12-30", "link", { href: "https://a.test" }))).toEqual([]);
  });

  test("finds a date split over two marks", () => {
    const content = [{ type: "text", text: "@2026-", marks: [{ type: "bold" }] }, { type: "text", text: "12-30" }];
    expect(datesIn({ type: "paragraph", content })).toEqual(["2026-12-30"]);
  });

  test("marks only dates inside an unchecked task as open", () => {
    const open = (block: Parameters<typeof headlessEditor>[0]) => findDateRanges(headlessEditor(block).state.doc)[0].inOpenTask;
    expect(open(task(false, "pay @2026-12-30"))).toBe(true);
    expect(open(task(true, "pay @2026-12-30"))).toBe(false);
    expect(open(paragraph("pay @2026-12-30"))).toBe(false);
  });
});
