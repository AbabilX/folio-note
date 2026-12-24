import { describe, expect, test } from "bun:test";
import { Folder01Icon, FolderOpenIcon, Note01Icon, Pdf01Icon, Rocket01Icon, LayoutTable01Icon, Xls01Icon } from "@hugeicons/core-free-icons";
import { colorCss } from "../../node-icon/model/icon-colors";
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

  test("a gallery icon draws in its color", () => {
    const page = makeNode(1, null, 0, { icon: "hi:Rocket01:red" });
    expect(rowIcon(page, false)).toEqual({ icon: Rocket01Icon, color: colorCss("red") });
  });

  test("a broken gallery icon falls back to the default", () => {
    expect(rowIcon(makeNode(1, null, 0, { icon: "hi:Gone:red" }), false)).toEqual({ icon: Note01Icon });
    expect(rowIcon(makeNode(1, null, 0, { kind: "folder", icon: "hi:Gone:red" }), true)).toEqual({ icon: FolderOpenIcon });
  });

  test("pages default to a page icon", () => {
    expect(rowIcon(makeNode(1, null, 0), false)).toEqual({ icon: Note01Icon });
  });

  test("a database shows a table until it gets its own icon", () => {
    expect(rowIcon(makeNode(1, null, 0), false, true)).toEqual({ icon: LayoutTable01Icon });
    expect(rowIcon(makeNode(1, null, 0, { icon: "🌱" }), false, true)).toEqual({ emoji: "🌱" });
    expect(rowIcon(makeNode(1, null, 0, { icon: "hi:Gone:red" }), false, true)).toEqual({ icon: LayoutTable01Icon });
  });

  test("files use the icon of their kind", () => {
    expect(rowIcon(makeNode(1, null, 0, { kind: "file", title: "a.pdf" }), false)).toEqual({ icon: Pdf01Icon });
    expect(rowIcon(makeNode(1, null, 0, { kind: "file", title: "a.csv" }), false)).toEqual({ icon: Xls01Icon });
  });
});
