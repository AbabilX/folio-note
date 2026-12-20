import { describe, expect, test } from "bun:test";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { journalDate, journalNeighbors } from "./journal-page";

const journal = makeNode(1, null, 0, { kind: "folder", title: "Journal" });
const day = makeNode(2, 1, 0, { title: "2026-12-20" });

describe("journalDate", () => {
  test("a date page inside the Journal folder is a journal page", () => {
    expect(journalDate([journal, day], day)).toBe("2026-12-20");
  });

  test("a date page elsewhere is not", () => {
    const other = makeNode(3, null, 1, { kind: "folder", title: "Notes" });
    const page = makeNode(4, 3, 0, { title: "2026-12-20" });
    expect(journalDate([journal, other, page], page)).toBeNull();
    expect(journalDate([journal, makeNode(5, null, 2, { title: "2026-12-20" })], makeNode(5, null, 2, { title: "2026-12-20" }))).toBeNull();
  });

  test("a normal page in Journal is not", () => {
    const note = makeNode(6, 1, 1, { title: "Ideas" });
    expect(journalDate([journal, note], note)).toBeNull();
  });

  test("a Journal folder nested deeper does not count", () => {
    const outer = makeNode(7, null, 3, { kind: "folder", title: "Archive" });
    const inner = makeNode(8, 7, 0, { kind: "folder", title: "Journal" });
    const page = makeNode(9, 8, 0, { title: "2026-12-20" });
    expect(journalDate([outer, inner, page], page)).toBeNull();
  });

  test("folders are never journal pages", () => {
    const folder = makeNode(10, 1, 2, { kind: "folder", title: "2026-12-20" });
    expect(journalDate([journal, folder], folder)).toBeNull();
  });
});

describe("journalNeighbors", () => {
  const page = (id: number, title: string) => makeNode(id, 1, id, { title });
  const nodes = [journal, page(10, "2026-12-01"), page(11, "2026-12-05"), page(12, "2026-12-18"), makeNode(13, 1, 13, { title: "Ideas" })];

  test("finds the nearest older and newer existing notes, skipping empty days", () => {
    const result = journalNeighbors(nodes, nodes[2], "2026-12-20");
    expect(result.previousId).toBe(10);
    expect(result.nextId).toBe(12);
  });

  test("has no older note before the first one", () => {
    expect(journalNeighbors(nodes, nodes[1], "2026-12-20").previousId).toBeNull();
  });

  test("past the newest note, next can only go to today", () => {
    const result = journalNeighbors(nodes, nodes[3], "2026-12-20");
    expect(result.nextId).toBeNull();
    expect(result.canOpenToday).toBe(true);
  });

  test("on today, or later, there is nothing newer", () => {
    const result = journalNeighbors(nodes, nodes[3], "2026-12-18");
    expect(result).toEqual({ previousId: 11, nextId: null, canOpenToday: false });
  });

  test("normal pages and other folders are not neighbours", () => {
    const other = makeNode(20, null, 5, { kind: "folder", title: "Notes" });
    const stray = makeNode(21, 20, 0, { title: "2026-12-10" });
    expect(journalNeighbors([...nodes, other, stray], nodes[2], "2026-12-20").previousId).toBe(10);
    expect(journalNeighbors([...nodes, other, stray], nodes[2], "2026-12-20").nextId).toBe(12);
  });
});
