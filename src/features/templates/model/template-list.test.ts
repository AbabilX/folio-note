import { describe, expect, test } from "bun:test";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { isTemplate, templateRows } from "./template-list";

const spaces = [
  { id: 1, name: "Home", icon: "🏠", position: 0, theme: "" },
  { id: 2, name: "Work", icon: "", position: 1, theme: "" },
];

describe("isTemplate", () => {
  test("is true only for pages in the list", () => {
    const list = [makeNode(3, null, 0)];
    expect(isTemplate(list, 3)).toBe(true);
    expect(isTemplate(list, 4)).toBe(false);
  });
});

describe("templateRows", () => {
  test("names the space of each template", () => {
    const rows = templateRows([makeNode(3, null, 0, { title: "Brief", space_id: 2 })], spaces);
    expect(rows).toEqual([{ node: expect.objectContaining({ id: 3 }), spaceName: "Work" }]);
  });

  test("keeps the current space first, then the stored order", () => {
    const list = [
      makeNode(1, null, 0, { title: "A", space_id: 1 }),
      makeNode(2, null, 0, { title: "B", space_id: 2 }),
      makeNode(3, null, 1, { title: "C", space_id: 2 }),
    ];
    expect(templateRows(list, spaces, 2).map((row) => row.node.id)).toEqual([2, 3, 1]);
  });

  test("a template of a deleted space shows an empty name", () => {
    expect(templateRows([makeNode(5, null, 0, { space_id: 9 })], spaces)[0].spaceName).toBe("");
  });

  test("search keeps titles that contain the words, any case", () => {
    const list = [makeNode(1, null, 0, { title: "Meeting notes" }), makeNode(2, null, 1, { title: "Weekly review" })];
    expect(templateRows(list, spaces, null, "MEET").map((row) => row.node.id)).toEqual([1]);
  });
});
