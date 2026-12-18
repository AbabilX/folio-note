import { describe, expect, test } from "bun:test";
import { Folder01Icon, FolderOpenIcon, Note01Icon, Pdf01Icon, Xls01Icon } from "@hugeicons/core-free-icons";
import { makeNode } from "../tree/test-nodes";
import { rowIcon } from "./row-icon";

describe("rowIcon", () => {
  test("folders show open and closed", () => {
    const folder = makeNode(1, null, 0, { kind: "folder" });
    expect(rowIcon(folder, false)).toEqual({ icon: Folder01Icon });
    expect(rowIcon(folder, true)).toEqual({ icon: FolderOpenIcon });
  });

  test("a chosen emoji wins for folders and pages", () => {
    expect(rowIcon(makeNode(1, null, 0, { icon: "🌱" }), false)).toEqual({ emoji: "🌱" });
    expect(rowIcon(makeNode(1, null, 0, { kind: "folder", icon: "🎯" }), true)).toEqual({ emoji: "🎯" });
  });

  test("pages default to a page icon", () => {
    expect(rowIcon(makeNode(1, null, 0), false)).toEqual({ icon: Note01Icon });
  });

  test("files use the icon of their kind", () => {
    expect(rowIcon(makeNode(1, null, 0, { kind: "file", title: "a.pdf" }), false)).toEqual({ icon: Pdf01Icon });
    expect(rowIcon(makeNode(1, null, 0, { kind: "file", title: "a.csv" }), false)).toEqual({ icon: Xls01Icon });
  });
});
