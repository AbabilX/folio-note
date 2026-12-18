import { describe, expect, test } from "bun:test";
import { autoContextItems, computeAutoMentions, manualPageIds, sameIds, visiblePageIds } from "./auto-mentions";

const nodes = [
  { id: 1, title: "Statistics notes", kind: "page" },
  { id: 2, title: "Launch plan", kind: "page" },
  { id: 3, title: "Study", kind: "folder" },
  { id: 4, title: "report.pdf", kind: "file" },
];

describe("visible pages", () => {
  test("only the main page when the side pane is closed", () => {
    const side = { sideOpen: false, tab: { kind: "page" as const, nodeId: 2, title: "Launch plan" } };
    expect(visiblePageIds(1, side, nodes)).toEqual([1]);
  });

  test("both pages when split view shows a page beside the main one", () => {
    const side = { sideOpen: true, tab: { kind: "page" as const, nodeId: 2, title: "Launch plan" } };
    expect(visiblePageIds(1, side, nodes)).toEqual([1, 2]);
  });

  test("files, folders, attachments and unknown ids are skipped", () => {
    const side = { sideOpen: true, tab: { kind: "file" as const, attachmentId: "a1", title: "photo.png" } };
    expect(visiblePageIds(4, side, nodes)).toEqual([]);
    expect(visiblePageIds(3, { sideOpen: false, tab: null }, nodes)).toEqual([]);
    expect(visiblePageIds(99, { sideOpen: false, tab: null }, nodes)).toEqual([]);
    expect(visiblePageIds(null, { sideOpen: true, tab: null }, nodes)).toEqual([]);
  });

  test("the same page on both sides is listed once", () => {
    const side = { sideOpen: true, tab: { kind: "page" as const, nodeId: 1, title: "Statistics notes" } };
    expect(visiblePageIds(1, side, nodes)).toEqual([1]);
  });
});

describe("auto mentions", () => {
  test("every visible page is mentioned by default", () => {
    expect(computeAutoMentions([1, 2], [], [])).toEqual([1, 2]);
  });

  test("dismissed pages stay out", () => {
    expect(computeAutoMentions([1, 2], [2], [])).toEqual([1]);
  });

  test("pages already mentioned by hand are not duplicated", () => {
    expect(computeAutoMentions([1, 2], [], [1])).toEqual([2]);
  });

  test("manual page ids ignore excerpt chips", () => {
    const pages = [{ id: 1 }, { id: 2, excerpt: "a quote" }];
    expect(manualPageIds(pages)).toEqual([1]);
  });

  test("auto ids turn into context items with live titles", () => {
    expect(autoContextItems([2, 99], nodes)).toEqual([{ id: 2, title: "Launch plan", kind: "page" }]);
  });

  test("same ids compares order and length", () => {
    expect(sameIds([1, 2], [1, 2])).toBe(true);
    expect(sameIds([1, 2], [2, 1])).toBe(false);
    expect(sameIds([1], [1, 2])).toBe(false);
  });
});
