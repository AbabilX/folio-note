import { describe, expect, test } from "bun:test";
import { parsePageContent } from "./parse-page-content";

describe("parsePageContent", () => {
  test("empty string is an empty page", () => expect(parsePageContent("")).toBeNull());
  test("broken json is an empty page", () => expect(parsePageContent("{oops")).toBeNull());
  test("json that is not a doc is an empty page", () =>
    expect(parsePageContent('{"type":"paragraph"}')).toBeNull());
  test("a doc is returned", () => {
    const doc = { type: "doc", content: [{ type: "paragraph" }] };
    expect(parsePageContent(JSON.stringify(doc))).toEqual(doc);
  });
});

function cellWidths(colwidth: unknown) {
  const cell = { type: "tableCell", attrs: { colspan: 1, rowspan: 1, colwidth }, content: [{ type: "paragraph" }] };
  const doc = { type: "doc", content: [{ type: "table", content: [{ type: "tableRow", content: [cell] }] }] };
  const parsed = parsePageContent(JSON.stringify(doc));
  return parsed?.content?.[0]?.content?.[0]?.content?.[0]?.attrs?.colwidth;
}

test("keeps numeric column widths", () => {
  expect(cellWidths([180, 240])).toEqual([180, 240]);
});

test("drops column widths that are not plain numbers", () => {
  expect(cellWidths(["100px; background:url(x)"])).toBeNull();
  expect(cellWidths([120, "1;color:red"])).toBeNull();
  expect(cellWidths("200")).toBeNull();
  expect(cellWidths([-5])).toBeNull();
});
