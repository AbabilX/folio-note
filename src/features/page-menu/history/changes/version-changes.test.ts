import { describe, expect, test } from "bun:test";
import { versionChanges } from "./version-changes";

const stored = (...lines: string[]) =>
  JSON.stringify({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) });

describe("versionChanges", () => {
  test("says what changed since the version", () => {
    const changes = versionChanges(stored("a"), stored("a", "new one"));
    expect(changes.summary).toBe("Since this version: 1 block added");
    expect(changes.marks).toHaveLength(1);
    expect(JSON.parse(changes.content).content).toHaveLength(2);
  });

  test("a very large page keeps the plain view and says why", () => {
    const large = stored(...Array.from({ length: 2001 }, (_, index) => `line ${index}`));
    const changes = versionChanges(large, stored("a"));
    expect(changes.content).toBe(large);
    expect(changes.marks).toEqual([]);
    expect(changes.summary).toBe("This page is too large to show changes.");
  });

  test("no changes is said plainly", () => {
    expect(versionChanges(stored("a"), stored("a")).summary).toBe("Since this version: No changes");
  });
});
