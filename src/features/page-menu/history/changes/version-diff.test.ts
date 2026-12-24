import { describe, expect, test } from "bun:test";
import { countChanges, versionDiff } from "./version-diff";

const text = (value: string) => ({ type: "text", text: value });
const paragraph = (value: string) => ({ type: "paragraph", content: [text(value)] });
const doc = (...content: object[]) => ({ type: "doc", content });
const item = (value: string) => ({ type: "listItem", content: [paragraph(value)] });
const list = (...items: object[]) => ({ type: "bulletList", content: items });
const kinds = (diff: ReturnType<typeof versionDiff>) => diff.marks.map((mark) => `${mark.kind}@${mark.path.join(".")}`);

describe("versionDiff", () => {
  test("same page has no marks", () => {
    const same = doc(paragraph("one"), paragraph("two"));
    expect(versionDiff(same, same)).toEqual({ doc: same, marks: [] });
  });

  test("shows added blocks in place and removed blocks where they were", () => {
    const diff = versionDiff(doc(paragraph("keep"), paragraph("old thing")), doc(paragraph("brand new"), paragraph("keep")));
    expect(diff.doc.content).toEqual([paragraph("brand new"), paragraph("keep"), paragraph("old thing")]);
    expect(kinds(diff)).toEqual(["added@0", "removed@2"]);
  });

  test("an edited paragraph is changed, with its words", () => {
    const diff = versionDiff(doc(paragraph("the quick fox")), doc(paragraph("the slow fox")));
    expect(kinds(diff)).toEqual(["changed@0"]);
    expect(diff.doc.content).toEqual([paragraph("the slow fox")]);
    expect(diff.marks[0].words).toContainEqual({ kind: "removed", text: "quick" });
    expect(diff.marks[0].words).toContainEqual({ kind: "added", text: "slow" });
  });

  test("an edited callout shows its words, not both texts glued together", () => {
    const callout = (value: string) => ({ type: "callout", attrs: { icon: "💡" }, content: [text(value)] });
    const diff = versionDiff(doc(callout("buy milk")), doc(callout("buy eggs")));
    expect(kinds(diff)).toEqual(["changed@0"]);
    expect(diff.doc.content).toEqual([callout("buy eggs")]);
    expect(diff.marks[0].words).toContainEqual({ kind: "removed", text: "milk" });
  });

  test("an unlike paragraph is removed and added, not changed", () => {
    const diff = versionDiff(doc(paragraph("apples and pears")), doc(paragraph("call the bank")));
    expect(kinds(diff)).toEqual(["removed@0", "added@1"]);
  });

  test("looks inside lists for the one item that moved on", () => {
    const diff = versionDiff(doc(list(item("milk"), item("eggs"))), doc(list(item("milk"), item("eggs"), item("rice"))));
    expect(kinds(diff)).toEqual(["added@0.2"]);
  });

  test("a changed block that cannot be merged shows old then new and counts once", () => {
    const table = (value: string) => ({ type: "table", content: [{ type: "tableRow", content: [{ type: "tableCell", content: [paragraph(value)] }] }] });
    const diff = versionDiff(doc(table("a b c")), doc(table("a b d")));
    expect(kinds(diff)).toEqual(["replaced@0", "changed@1"]);
    expect(countChanges(diff.marks)).toEqual({ added: 0, removed: 0, changed: 1 });
  });

  test("a missing doc is an empty doc", () => {
    expect(kinds(versionDiff(null, doc(paragraph("x"))))).toEqual(["added@0"]);
    expect(kinds(versionDiff(doc(paragraph("x")), null))).toEqual(["removed@0"]);
  });
});
