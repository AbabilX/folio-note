import { describe, expect, test } from "bun:test";
import { makeNode } from "../tree/test-nodes";
import { rowIcon } from "./row-icon";

describe("rowIcon", () => {
  test("folders show open and closed", () => {
    const folder = makeNode(1, null, 0, { kind: "folder" });
    expect(rowIcon(folder, false)).toBe("📁");
    expect(rowIcon(folder, true)).toBe("📂");
  });

  test("a chosen icon wins for folders and pages", () => {
    expect(rowIcon(makeNode(1, null, 0, { icon: "🌱" }), false)).toBe("🌱");
    expect(rowIcon(makeNode(1, null, 0, { kind: "folder", icon: "🎯" }), true)).toBe("🎯");
  });

  test("pages default to a page icon", () => {
    expect(rowIcon(makeNode(1, null, 0), false)).toBe("📄");
  });

  test("files use the icon of their kind", () => {
    expect(rowIcon(makeNode(1, null, 0, { kind: "file", title: "a.pdf" }), false)).toBe("📕");
    expect(rowIcon(makeNode(1, null, 0, { kind: "file", title: "a.csv" }), false)).toBe("📊");
  });
});
