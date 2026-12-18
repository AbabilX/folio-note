import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { activeHeadingIndex, indentStep, readHeadings, sameHeadings } from "./outline-headings";

const schema = getSchema([StarterKit]);

function heading(level: number, text: string) {
  return { type: "heading", attrs: { level }, content: text ? [{ type: "text", text }] : [] };
}

describe("readHeadings", () => {
  const doc = schema.nodeFromJSON({
    type: "doc",
    content: [
      heading(1, "শুরু"),
      { type: "paragraph", content: [{ type: "text", text: "body" }] },
      heading(2, "Plan"),
      heading(4, "Too deep"),
      heading(3, ""),
      { type: "blockquote", content: [heading(3, "Quoted")] },
    ],
  });

  test("lists H1 to H3 with text, level and position, skipping empty and deeper ones", () => {
    const headings = readHeadings(doc);
    expect(headings.map((item) => [item.level, item.text])).toEqual([
      [1, "শুরু"],
      [2, "Plan"],
      [3, "Quoted"],
    ]);
    expect(doc.nodeAt(headings[1].position)?.textContent).toBe("Plan");
  });
});

describe("indentStep", () => {
  test("the biggest heading on the page starts at zero", () => {
    expect(indentStep(2, [2, 3, 3])).toBe(0);
    expect(indentStep(3, [2, 3, 3])).toBe(1);
    expect(indentStep(3, [1, 3])).toBe(2);
  });
});

describe("activeHeadingIndex", () => {
  test("picks the last heading above the reading line", () => {
    expect(activeHeadingIndex([-300, -20, 400], 80)).toBe(1);
  });

  test("falls back to the first heading when none has been passed", () => {
    expect(activeHeadingIndex([200, 500], 80)).toBe(0);
  });

  test("no headings gives -1", () => {
    expect(activeHeadingIndex([], 80)).toBe(-1);
  });
});

describe("sameHeadings", () => {
  const first = [{ level: 1, text: "A", position: 0 }];

  test("equal lists match", () => {
    expect(sameHeadings(first, [{ level: 1, text: "A", position: 0 }])).toBe(true);
  });

  test("a moved or renamed heading does not match", () => {
    expect(sameHeadings(first, [{ level: 1, text: "A", position: 4 }])).toBe(false);
    expect(sameHeadings(first, [{ level: 1, text: "B", position: 0 }])).toBe(false);
    expect(sameHeadings(first, [])).toBe(false);
  });
});
