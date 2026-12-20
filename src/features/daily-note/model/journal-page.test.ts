import { describe, expect, test } from "bun:test";
import { makeNode } from "../../sidebar/tree/test-nodes";
import { journalDate } from "./journal-page";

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
